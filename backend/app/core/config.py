import os
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

# Determine project base paths so .env is reliably discovered
CURRENT_FILE = Path(__file__).resolve()
APP_DIR = CURRENT_FILE.parent.parent  # backend/app
BACKEND_DIR = APP_DIR.parent         # backend
ROOT_DIR = BACKEND_DIR.parent        # medicine-backend-complete


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./medicine.db"
    MONGODB_URI: str | None = Field(default=None, validation_alias="MONGODB_URI")
    MONGODB_DB_NAME: str = Field(default="PharmaPulse", validation_alias="MONGODB_DB_NAME")
    JWT_SECRET: str = "production-ready-medicine-secret-key-32bytes-secure"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440  # 24 hours
    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,https://pharmapulse.vercel.app"
    ADMIN_EMAIL: str = "admin@example.com"
    ADMIN_PASSWORD: str = "ChangeMe123"
    UPLOAD_DIR: str = "uploads"

    # SMTP / Gmail Configuration
    SMTP_HOST: str = Field(default="smtp.gmail.com")
    SMTP_PORT: int = Field(default=587)
    SMTP_USER: str | None = Field(default=None, validation_alias="SMTP_USER")
    SMTP_PASS: str | None = Field(default=None, validation_alias="SMTP_PASS")
    SMTP_PASSWORD: str | None = Field(default=None, validation_alias="SMTP_PASSWORD")
    GMAIL_APP_PASSWORD: str | None = Field(default=None, validation_alias="GMAIL_APP_PASSWORD")
    GMAIL_USER: str | None = Field(default=None, validation_alias="GMAIL_USER")
    SMTP_FROM: str | None = Field(default=None)
    RESEND_API_KEY: str | None = Field(default=None, validation_alias="RESEND_API_KEY")
    BREVO_API_KEY: str | None = Field(default=None, validation_alias="BREVO_API_KEY")
    DEV_MOCK_OTP: bool = Field(default=False, validation_alias="DEV_MOCK_OTP")

    # AI Model Configuration (Google Gemini / OpenAI)
    GEMINI_API_KEY: str | None = Field(default=None, validation_alias="GEMINI_API_KEY")
    GOOGLE_API_KEY: str | None = Field(default=None, validation_alias="GOOGLE_API_KEY")
    OPENAI_API_KEY: str | None = Field(default=None, validation_alias="OPENAI_API_KEY")
    AI_MODEL: str = Field(default="gemini-1.5-flash", validation_alias="AI_MODEL")

    @property
    def effective_smtp_host(self) -> str:
        return (self.SMTP_HOST or "smtp.gmail.com").strip()

    @property
    def effective_smtp_port(self) -> int:
        try:
            return int(self.SMTP_PORT or 587)
        except (ValueError, TypeError):
            return 587

    @property
    def effective_smtp_user(self) -> str | None:
        user = self.SMTP_USER or self.GMAIL_USER
        return user.strip() if user else None

    @property
    def effective_smtp_pass(self) -> str | None:
        pwd = self.SMTP_PASS or self.SMTP_PASSWORD or self.GMAIL_APP_PASSWORD
        if pwd:
            # Gmail App Passwords often have spaces when copied, e.g. "abcd efgh ijkl mnop"
            return pwd.replace(" ", "").strip()
        return None

    @property
    def effective_smtp_from(self) -> str:
        if self.SMTP_FROM and self.SMTP_FROM.strip():
            return self.SMTP_FROM.strip()
        user = self.effective_smtp_user
        if user:
            return f"PharmaPulse Healthcare <{user}>"
        return "PharmaPulse Security <noreply@pharmapulse.health>"

    @property
    def effective_upload_dir(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        if p.is_absolute():
            return p
        return BACKEND_DIR / p

    @property
    def licenses_upload_dir(self) -> Path:
        d = self.effective_upload_dir / "licenses"
        d.mkdir(parents=True, exist_ok=True)
        return d

    model_config = SettingsConfigDict(
        env_file=[
            str(BACKEND_DIR / ".env"),
            str(ROOT_DIR / ".env"),
            ".env",
        ],
        extra="ignore",
    )


settings = Settings()
