import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  MapPin,
  Building2,
  Phone,
  Search,
  Navigation,
  FileBadge,
  Clock,
  Sparkles,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import api from '../../api/client';
import { StatusBadge } from '../../components/StatusBadge';

// Leaflet custom icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

export const NearbyPharmacies = () => {
  const { t } = useTranslation();
  const [pharmacies, setPharmacies] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [userLocation] = useState({ lat: 12.9716, lng: 77.5946 });

  const fetchPharmacies = async () => {
    setLoading(true);
    try {
      const res = await api.get(
        `/pharmacies/nearby?lat=${userLocation.lat}&lng=${userLocation.lng}&radius_km=30`
      );
      setPharmacies(res.data || []);
    } catch (err) {
      console.error('Failed to load nearby pharmacies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const filteredPharmacies = pharmacies.filter((p) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      p.name?.toLowerCase().includes(query) ||
      p.city?.toLowerCase().includes(query) ||
      p.address?.toLowerCase().includes(query) ||
      p.drug_license_no?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">
              Geo-Location Network
            </span>
            <span className="text-xs text-slate-400 font-medium">Licensed Retail Outlets</span>
          </div>
          <h1 className="text-2xl font-black text-navy-900 tracking-tight">
            {t('menu.nearbyPharmacies', 'Nearby Verified Pharmacies')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
            Locate government-approved pharmacies in your immediate vicinity. Verify active Form 20/21 drug licenses, check distances, and navigate directly.
          </p>
        </div>

        <button
          onClick={fetchPharmacies}
          disabled={loading}
          className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-2xl transition-all self-start sm:self-auto flex items-center gap-2 text-xs font-bold"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Stores</span>
        </button>
      </div>

      {/* Main Grid: Interactive Map + List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive Map Column (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-4 border border-slate-200 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-3 px-2">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-emerald-600" />
              <h2 className="font-bold text-navy-900 text-sm">Interactive Geo-Map</h2>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Centered on Bengaluru, Karnataka (12.9716, 77.5946)
            </span>
          </div>

          <div className="w-full h-[420px] rounded-2xl overflow-hidden border border-slate-200 relative z-0">
            <MapContainer
              center={[userLocation.lat, userLocation.lng]}
              zoom={12}
              scrollWheelZoom={false}
              className="w-full h-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {filteredPharmacies.map((pharmacy) => {
                const lat = Number(pharmacy.lat);
                const lng = Number(pharmacy.lng);
                if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
                return (
                  <Marker key={pharmacy.id} position={[lat, lng]}>
                    <Popup>
                      <div className="text-xs p-1 space-y-1">
                        <strong className="text-navy-900 block font-bold text-sm">
                          {pharmacy.name}
                        </strong>
                        <p className="text-slate-600">{pharmacy.address}</p>
                        <p className="text-slate-500 font-mono text-[10px]">
                          DL: {pharmacy.drug_license_no}
                        </p>
                        {pharmacy.contact_phone && (
                          <p className="text-slate-600 flex items-center gap-1 font-semibold">
                            📞 {pharmacy.contact_phone}
                          </p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        {/* Pharmacy Store Directory Column (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-black text-navy-900 text-base">Verified Dispensaries</h2>
              <span className="text-xs font-bold text-slate-500">
                {filteredPharmacies.length} available
              </span>
            </div>

            {/* Filter Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by store name, street, or DL..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* List */}
            {loading ? (
              <div className="p-12 text-center text-slate-400 text-xs">Loading pharmacies...</div>
            ) : filteredPharmacies.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-navy-900">No matching pharmacies found</p>
                <p className="text-[11px] text-slate-500">Try adjusting your search query.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                {filteredPharmacies.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 bg-slate-50 hover:bg-emerald-50/40 rounded-2xl border border-slate-200/80 transition-all card-hover space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="truncate">
                        <h3 className="font-bold text-navy-900 text-xs truncate">{p.name}</h3>
                        <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                          <span>{p.address}, {p.city}</span>
                        </p>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex-shrink-0">
                        {p.distance_km ? `${p.distance_km.toFixed(1)} km` : 'Active'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px] text-slate-600">
                      <span className="font-mono text-[10px]">DL: {p.drug_license_no}</span>
                      {p.contact_phone && (
                        <a
                          href={`tel:${p.contact_phone}`}
                          className="font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3" />
                          <span>{p.contact_phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              Need medicine from one of these locations? Use the Search Medicines tab to check inventory.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
