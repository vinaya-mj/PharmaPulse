import os
import re
import json
import asyncio
import sqlite3
import logging
from typing import Optional, Any, List, Dict
from pathlib import Path

from fastapi import HTTPException
from pymongo import AsyncMongoClient
from app.core.config import settings, BACKEND_DIR

logger = logging.getLogger("pharmapulse.mongodb")


# =====================================================================
# SQLITE ASYNC ADAPTER FOR SEAMLESS LOCAL & OFFLINE RESILIENCE
# =====================================================================

class SQLiteCursor:
    def __init__(self, items: list):
        self._items = items
        self._index = 0

    def sort(self, key_or_list, direction: Optional[int] = None):
        sort_specs = key_or_list if isinstance(key_or_list, list) else [(key_or_list, direction if direction is not None else 1)]
        for field, dir_val in reversed(sort_specs):
            is_desc = dir_val == -1 or dir_val == "desc"
            self._items.sort(
                key=lambda x: (x.get(field) is None, x.get(field) if x.get(field) is not None else ""),
                reverse=is_desc,
            )
        return self

    def skip(self, count: int):
        if count and count > 0:
            self._items = self._items[count:]
        return self

    def limit(self, count: Optional[int]):
        if count is not None and count >= 0:
            self._items = self._items[:count]
        return self

    def __aiter__(self):
        self._index = 0
        return self

    async def __anext__(self):
        if self._index < len(self._items):
            item = self._items[self._index]
            self._index += 1
            return item
        raise StopAsyncIteration

    async def to_list(self, length: Optional[int] = None) -> list:
        if length is None:
            return list(self._items)
        return list(self._items[:length])


class SQLiteCollection:
    def __init__(self, table_name: str, db_file: str):
        self.table_name = table_name
        self.db_file = db_file

    def _get_conn(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_file, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        return conn

    def _deserialize_val(self, val):
        if val is None:
            return None
        if isinstance(val, (int, float, bool)):
            return val
        if isinstance(val, str):
            val_strip = val.strip()
            if (val_strip.startswith("{") and val_strip.endswith("}")) or (val_strip.startswith("[") and val_strip.endswith("]")):
                try:
                    return json.loads(val_strip)
                except Exception:
                    pass
        return val

    def _serialize_val(self, val):
        if val is None:
            return None
        if isinstance(val, (dict, list)):
            return json.dumps(val)
        return val

    def _matches(self, doc: dict, query: dict) -> bool:
        if not query:
            return True
        for k, v in query.items():
            if k == "$or":
                if not any(self._matches(doc, sub) for sub in v):
                    return False
            elif k == "$and":
                if not all(self._matches(doc, sub) for sub in v):
                    return False
            elif isinstance(v, dict):
                val = doc.get(k)
                if "$in" in v:
                    target_list = [str(x).lower() if isinstance(x, str) else x for x in v["$in"]]
                    cmp_val = str(val).lower() if isinstance(val, str) else val
                    if cmp_val not in target_list:
                        return False
                if "$nin" in v:
                    if val in v["$nin"]:
                        return False
                if "$gt" in v:
                    if val is None or val <= v["$gt"]:
                        return False
                if "$gte" in v:
                    if val is None or val < v["$gte"]:
                        return False
                if "$lt" in v:
                    if val is None or val >= v["$lt"]:
                        return False
                if "$lte" in v:
                    if val is None or val > v["$lte"]:
                        return False
                if "$ne" in v:
                    if val == v["$ne"]:
                        return False
                if "$regex" in v:
                    pattern = v["$regex"]
                    flags = re.IGNORECASE if v.get("$options") == "i" else 0
                    if not re.search(pattern, str(val or ""), flags):
                        return False
            else:
                doc_val = doc.get(k)
                if doc_val is None and v is None:
                    continue
                if isinstance(doc_val, str) and isinstance(v, str):
                    if doc_val.strip().lower() != v.strip().lower():
                        return False
                elif doc_val != v:
                    if doc_val is not None and v is not None:
                        try:
                            if str(doc_val).strip() == str(v).strip():
                                continue
                        except Exception:
                            pass
                    return False
        return True

    def find(self, query: Optional[dict] = None, sort: Optional[list] = None, skip: int = 0, limit: Optional[int] = None) -> SQLiteCursor:
        conn = self._get_conn()
        try:
            cursor = conn.cursor()
            cursor.execute(f"SELECT * FROM {self.table_name}")
            raw_rows = cursor.fetchall()
            rows = []
            for r in raw_rows:
                d = {k: self._deserialize_val(r[k]) for k in r.keys()}
                if "id" in d and "_id" not in d:
                    d["_id"] = d["id"]
                rows.append(d)
        except Exception:
            rows = []
        finally:
            conn.close()

        filtered = [r for r in rows if self._matches(r, query or {})]

        if sort:
            for field, direction in reversed(sort):
                filtered.sort(
                    key=lambda x: (x.get(field) is None, x.get(field)),
                    reverse=(direction == -1 or direction == "desc")
                )

        if skip:
            filtered = filtered[skip:]
        if limit is not None:
            filtered = filtered[:limit]

        return SQLiteCursor(filtered)

    async def find_one(self, query: Optional[dict] = None, sort: Optional[list] = None) -> Optional[dict]:
        res = await self.find(query, sort=sort, limit=1).to_list(1)
        return res[0] if res else None

    async def count_documents(self, query: Optional[dict] = None) -> int:
        res = await self.find(query).to_list()
        return len(res)

    def _ensure_table_and_cols(self, cursor, keys) -> tuple[list[str], list]:
        cursor.execute(f"PRAGMA table_info({self.table_name})")
        info = cursor.fetchall()
        cols = [r["name"] for r in info]
        if not cols:
            cursor.execute(f"CREATE TABLE IF NOT EXISTS {self.table_name} (id INTEGER PRIMARY KEY AUTOINCREMENT)")
            cols = ["id"]
            cursor.execute(f"PRAGMA table_info({self.table_name})")
            info = cursor.fetchall()
        for k in keys:
            if k != "_id" and k not in cols and re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", str(k)):
                try:
                    cursor.execute(f"ALTER TABLE {self.table_name} ADD COLUMN {k} TEXT")
                    cols.append(k)
                except Exception:
                    pass
        return cols, info

    async def insert_one(self, doc: dict) -> Any:
        conn = self._get_conn()
        try:
            cursor = conn.cursor()
            cols, info = self._ensure_table_and_cols(cursor, doc.keys())

            data = {k: self._serialize_val(v) for k, v in doc.items() if k != "_id" and k in cols}
            # Supply safe defaults for any legacy SQLite NOT NULL columns omitted by MongoDB-style documents
            for r in info:
                cname = r["name"]
                if r["notnull"] == 1 and r["dflt_value"] is None and r["pk"] == 0 and cname not in data:
                    ctype = str(r["type"] or "").upper()
                    if "INT" in ctype or "BOOL" in ctype:
                        data[cname] = 0
                    elif "REAL" in ctype or "FLOA" in ctype or "NUM" in ctype:
                        data[cname] = 0.0
                    else:
                        data[cname] = ""
            if not data:
                class InsertResult:
                    def __init__(self, iid):
                        self.inserted_id = iid
                return InsertResult(doc.get("id"))
            col_names = ", ".join(data.keys())
            placeholders = ", ".join(["?"] * len(data))
            sql = f"INSERT INTO {self.table_name} ({col_names}) VALUES ({placeholders})"
            cursor.execute(sql, list(data.values()))
            conn.commit()
            inserted_id = doc.get("id") or cursor.lastrowid
        finally:
            conn.close()

        class InsertResult:
            def __init__(self, iid):
                self.inserted_id = iid
        return InsertResult(inserted_id)

    async def update_one(self, filter_query: dict, update: dict, upsert: bool = False) -> Any:
        matched = await self.find_one(filter_query)
        conn = self._get_conn()
        modified_count = 0
        try:
            cursor = conn.cursor()

            if matched:
                new_doc = dict(matched)
                if "$set" in update:
                    new_doc.update(update["$set"])
                if "$inc" in update:
                    for ik, iv in update["$inc"].items():
                        new_doc[ik] = (new_doc.get(ik) or 0) + iv
                cols, _ = self._ensure_table_and_cols(cursor, new_doc.keys())

                set_clauses = []
                set_vals = []
                for k, v in new_doc.items():
                    if k in cols and k != "id":
                        set_clauses.append(f"{k} = ?")
                        set_vals.append(self._serialize_val(v))

                if set_clauses and "id" in matched:
                    set_vals.append(matched["id"])
                    sql = f"UPDATE {self.table_name} SET {', '.join(set_clauses)} WHERE id = ?"
                    cursor.execute(sql, set_vals)
                    conn.commit()
                    modified_count = 1
            elif upsert:
                doc_to_insert = dict(filter_query)
                if "$set" in update:
                    doc_to_insert.update(update["$set"])
                cols, _ = self._ensure_table_and_cols(cursor, doc_to_insert.keys())
                data = {k: self._serialize_val(v) for k, v in doc_to_insert.items() if k in cols and k != "_id"}
                if data:
                    col_names = ", ".join(data.keys())
                    placeholders = ", ".join(["?"] * len(data))
                    cursor.execute(f"INSERT INTO {self.table_name} ({col_names}) VALUES ({placeholders})", list(data.values()))
                    conn.commit()
                    modified_count = 1
        finally:
            conn.close()

        class UpdateResult:
            def __init__(self, mc):
                self.matched_count = 1 if matched else 0
                self.modified_count = mc
        return UpdateResult(modified_count)

    async def find_one_and_update(self, filter_query: dict, update: dict, upsert: bool = False, return_document=None) -> Any:
        await self.update_one(filter_query, update, upsert=upsert)
        return await self.find_one(filter_query)

    async def update_many(self, filter_query: dict, update: dict, upsert: bool = False) -> Any:
        docs = await self.find(filter_query).to_list()
        mc = 0
        for d in docs:
            res = await self.update_one({"id": d["id"]}, update, upsert=False)
            mc += res.modified_count
        class UpdateResult:
            def __init__(self, c):
                self.matched_count = len(docs)
                self.modified_count = c
        return UpdateResult(mc)

    async def delete_one(self, filter_query: dict) -> Any:
        doc = await self.find_one(filter_query)
        deleted = 0
        if doc and "id" in doc:
            conn = self._get_conn()
            try:
                cursor = conn.cursor()
                cursor.execute(f"DELETE FROM {self.table_name} WHERE id = ?", (doc["id"],))
                conn.commit()
                deleted = 1
            finally:
                conn.close()
        class DeleteResult:
            def __init__(self, d):
                self.deleted_count = d
        return DeleteResult(deleted)

    async def delete_many(self, filter_query: dict) -> Any:
        docs = await self.find(filter_query).to_list()
        deleted = 0
        if docs:
            ids = [d["id"] for d in docs if "id" in d]
            if ids:
                conn = self._get_conn()
                try:
                    cursor = conn.cursor()
                    placeholders = ", ".join(["?"] * len(ids))
                    cursor.execute(f"DELETE FROM {self.table_name} WHERE id IN ({placeholders})", ids)
                    conn.commit()
                    deleted = len(ids)
                finally:
                    conn.close()
        class DeleteResult:
            def __init__(self, d):
                self.deleted_count = d
        return DeleteResult(deleted)

    async def create_index(self, *args, **kwargs):
        # Indexes are already created on SQLite schema
        return "idx_ok"

    async def distinct(self, field: str, filter_query: Optional[dict] = None) -> list:
        docs = await self.find(filter_query).to_list()
        seen = []
        for d in docs:
            val = d.get(field)
            if val is not None and val not in seen:
                seen.append(val)
        return seen

    async def aggregate(self, pipeline: List[dict]) -> SQLiteCursor:
        docs = await self.find({}).to_list()
        for stage in pipeline:
            if "$match" in stage:
                q = stage["$match"]
                docs = [d for d in docs if self._matches(d, q)]
            elif "$group" in stage:
                spec = stage["$group"]
                id_expr = spec.get("_id")
                groups: Dict[Any, list] = {}
                for d in docs:
                    if isinstance(id_expr, str) and id_expr.startswith("$"):
                        g_key = d.get(id_expr[1:])
                    elif isinstance(id_expr, dict):
                        g_key = tuple((k, d.get(v[1:]) if isinstance(v, str) and v.startswith("$") else v) for k, v in id_expr.items())
                    else:
                        g_key = id_expr
                    groups.setdefault(g_key, []).append(d)

                new_docs = []
                for g_key, g_rows in groups.items():
                    if isinstance(id_expr, dict):
                        out_id = dict(zip(id_expr.keys(), g_key))
                    else:
                        out_id = g_key
                    row_out = {"_id": out_id}
                    for field, agg_op in spec.items():
                        if field == "_id" or not isinstance(agg_op, dict):
                            continue
                        if "$sum" in agg_op:
                            expr = agg_op["$sum"]
                            if isinstance(expr, (int, float)):
                                row_out[field] = sum(expr for _ in g_rows)
                            elif isinstance(expr, str) and expr.startswith("$"):
                                fname = expr[1:]
                                row_out[field] = sum(float(r.get(fname) or 0) for r in g_rows)
                        elif "$max" in agg_op:
                            expr = agg_op["$max"]
                            fname = expr[1:] if isinstance(expr, str) and expr.startswith("$") else expr
                            vals = [r.get(fname) for r in g_rows if r.get(fname) is not None]
                            row_out[field] = max(vals) if vals else None
                        elif "$min" in agg_op:
                            expr = agg_op["$min"]
                            fname = expr[1:] if isinstance(expr, str) and expr.startswith("$") else expr
                            vals = [r.get(fname) for r in g_rows if r.get(fname) is not None]
                            row_out[field] = min(vals) if vals else None
                    new_docs.append(row_out)
                docs = new_docs
            elif "$sort" in stage:
                for field, direction in reversed(list(stage["$sort"].items())):
                    docs.sort(
                        key=lambda x: (x.get(field) is None, x.get(field) if x.get(field) is not None else ""),
                        reverse=(direction == -1 or direction == "desc"),
                    )
        return SQLiteCursor(docs)


class SQLiteFallbackDB:
    def __init__(self, database_url: str):
        # Extract sqlite file path from sqlite:///./medicine.db
        if database_url.startswith("sqlite:///"):
            raw_path = database_url.replace("sqlite:///", "", 1)
        else:
            raw_path = database_url
        p = Path(raw_path)
        if not p.is_absolute():
            backend_candidate = (BACKEND_DIR / p).resolve()
            if backend_candidate.exists():
                p = backend_candidate
            else:
                p = p.resolve()
        self.db_file = str(p)

    def __getitem__(self, collection_name: str) -> SQLiteCollection:
        return SQLiteCollection(collection_name, self.db_file)

    async def list_collection_names(self) -> List[str]:
        conn = sqlite3.connect(self.db_file)
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%';")
            return [r[0] for r in cursor.fetchall()]
        except Exception:
            return []
        finally:
            conn.close()


# =====================================================================
# MONGODB MANAGER WITH DUAL-DATABASE HYBRID TOLERANCE
# =====================================================================

class MongoDBManager:
    client: Optional[AsyncMongoClient] = None
    db: Any = None
    is_connected: bool = False
    is_fallback: bool = False
    _loop: Any = None

    @classmethod
    async def connect(cls):
        uri = settings.MONGODB_URI or os.getenv("MONGODB_URI")
        db_name = settings.MONGODB_DB_NAME or os.getenv("MONGODB_DB_NAME", "PharmaPulse")
        try:
            cls._loop = asyncio.get_running_loop()
        except RuntimeError:
            cls._loop = None

        if uri:
            client_kwargs = {
                "serverSelectionTimeoutMS": 4000,
                "connectTimeoutMS": 5000,
                "socketTimeoutMS": 10000,
                "maxPoolSize": 150,
                "minPoolSize": 10,
                "maxIdleTimeMS": 45000,
                "retryWrites": True,
                "retryReads": True,
            }
            try:
                import certifi
                client_kwargs["tlsCAFile"] = certifi.where()
            except ImportError:
                pass

            try:
                logger.info("Connecting to MongoDB Atlas (DB: %s)...", db_name)
                candidate_client = AsyncMongoClient(uri, **client_kwargs)
                await candidate_client.admin.command('ping')
                cls.client = candidate_client
                cls.db = candidate_client[db_name]
                cls.is_connected = True
                cls.is_fallback = False
                logger.info("Successfully connected to MongoDB Atlas.")

                # Ensure essential indexes
                for col_name, idx_spec, idx_kwargs in [
                    ("users", "id", {"unique": True}),
                    ("users", "email", {"unique": True}),
                    ("pharmacies", "id", {"unique": True}),
                    ("pharmacies", "owner_id", {}),
                    ("pharmacies", "status", {}),
                    ("pharmacies", "drug_license_no", {}),
                    ("medicines", "id", {"unique": True}),
                    ("medicines", "name", {}),
                    ("email_verifications", [("email", 1), ("purpose", 1)], {}),
                    ("notifications", [("user_id", 1), ("panel", 1)], {}),
                    ("medicine_batches", [("pharmacy_id", 1), ("medicine_id", 1)], {}),
                    ("medicine_batches", [("pharmacy_id", 1), ("expiry_date", 1)], {}),
                    ("customer_requests", [("customer_id", 1), ("pharmacy_id", 1)], {}),
                    ("audit_logs", [("created_at", -1)], {}),
                    ("sales", [("pharmacy_id", 1), ("sold_at", -1)], {}),
                    ("support_tickets", "ticket_id", {"unique": True, "sparse": True}),
                ]:
                    try:
                        await cls.db[col_name].create_index(idx_spec, **idx_kwargs)
                    except Exception:
                        pass
                return
            except Exception as e:
                logger.warning(
                    "MongoDB Atlas connection unavailable (%s). Engaging SQLite local database engine.",
                    e
                )

        # Seamlessly fallback to SQLite database
        cls.is_connected = False
        cls.is_fallback = True
        cls.client = None
        cls.db = SQLiteFallbackDB(settings.DATABASE_URL)
        logger.info("PharmaPulse local SQLite storage active (%s).", settings.DATABASE_URL)

    @classmethod
    async def close(cls):
        if cls.client:
            try:
                running_loop = asyncio.get_running_loop()
            except RuntimeError:
                running_loop = None
            if cls._loop is None or running_loop is cls._loop:
                try:
                    logger.info("Closing MongoDB Atlas connection...")
                    await cls.client.close()
                except Exception:
                    pass
            cls.client = None
        cls.db = None
        cls.is_connected = False
        cls._loop = None

    @classmethod
    async def _ensure_connected(cls):
        try:
            running_loop = asyncio.get_running_loop()
        except RuntimeError:
            running_loop = None

        if cls.db is None or (cls.client is not None and running_loop is not None and cls._loop is not running_loop):
            cls.client = None
            cls.db = None
            await cls.connect()

    @classmethod
    async def get_next_id(cls, collection_name: str) -> int:
        await cls._ensure_connected()
        try:
            latest = await cls.db[collection_name].find_one({}, sort=[("id", -1)])
            if latest and "id" in latest and isinstance(latest["id"], int):
                return latest["id"] + 1
        except Exception:
            pass
        return 1


async def get_mongo_db():
    await MongoDBManager._ensure_connected()
    return MongoDBManager.db
