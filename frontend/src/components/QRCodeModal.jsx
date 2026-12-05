import React from 'react';
import {
  X,
  QrCode,
  CheckCircle2,
  Clock,
  Building2,
  Phone,
  Pill,
  ShieldCheck,
  AlertTriangle,
  Receipt,
  Download
} from 'lucide-react';

export const QRCodeModal = ({ isOpen, onClose, reservation }) => {
  if (!isOpen || !reservation) return null;

  const {
    reservation_code,
    qr_data,
    medicine,
    pharmacy,
    quantity,
    total_price,
    expires_at,
    status = 'pending',
    created_at,
  } = reservation;

  const qrPayload = qr_data || reservation_code || `PP-RES-${reservation.id}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&data=${encodeURIComponent(
    qrPayload
  )}`;

  const isCollected = status === 'collected';
  const isCancelled = status === 'cancelled';
  const isConfirmed = status === 'confirmed';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-navy-900 to-navy-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm tracking-wide">Medicine Reservation QR</h3>
              <p className="text-[10px] text-slate-300">PharmaPulse Digital Pickup Pass</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-center">
          {/* Status Badge */}
          <div>
            {isCollected ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                DISPENSED & COLLECTED
              </span>
            ) : isCancelled ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                RESERVATION CANCELLED
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                <Clock className="w-3.5 h-3.5 text-blue-600" />
                ACTIVE HOLD • READY FOR PICKUP
              </span>
            )}
          </div>

          {/* QR Code Frame */}
          <div className="mx-auto w-56 h-56 p-3 bg-white border-2 border-dashed border-emerald-500/60 rounded-3xl shadow-inner flex flex-col items-center justify-center relative group">
            <img
              src={qrImageUrl}
              alt={`QR Code for ${reservation_code}`}
              className={`w-48 h-48 rounded-xl object-contain transition-opacity duration-200 ${
                isCollected || isCancelled ? 'opacity-40 grayscale' : 'opacity-100'
              }`}
            />
            {(isCollected || isCancelled) && (
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="px-3 py-1.5 bg-navy-950/80 text-white text-xs font-bold rounded-xl backdrop-blur-xs">
                  {isCollected ? 'CLAIMED' : 'VOID'}
                </span>
              </div>
            )}
          </div>

          {/* Reservation Code Highlight */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
              Reservation Code
            </span>
            <span className="font-mono text-lg font-black text-navy-950 tracking-wider">
              {reservation_code || `PP-RES-${reservation.id}`}
            </span>
          </div>

          {/* Item & Pharmacy Summary */}
          <div className="bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 text-left space-y-2 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 flex items-center gap-1">
                <Pill className="w-3.5 h-3.5 text-emerald-600" /> Medicine:
              </span>
              <strong className="text-navy-950 font-bold text-right">
                {medicine?.name || reservation.medicine_name} {medicine?.strength || ''}
              </strong>
            </div>

            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 flex items-center gap-1">
                <Receipt className="w-3.5 h-3.5 text-slate-400" /> Reserved Quantity:
              </span>
              <strong className="text-navy-950 font-bold">
                {quantity} Units
              </strong>
            </div>

            {total_price != null && (
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="text-slate-500">Payable at Counter:</span>
                <strong className="text-emerald-700 font-black text-sm">
                  ₹{Number(total_price).toFixed(2)}
                </strong>
              </div>
            )}

            <div className="flex items-start justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5 text-blue-600" /> Pharmacy:
              </span>
              <div className="text-right">
                <strong className="text-navy-950 block">{pharmacy?.name || reservation.pharmacy_name}</strong>
                <span className="text-[11px] text-slate-500">{pharmacy?.city || ''}</span>
              </div>
            </div>

            {expires_at && (
              <div className="flex items-center justify-between pt-1">
                <span className="text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-500" /> Valid Until:
                </span>
                <span className="text-amber-800 font-bold text-[11px]">
                  {new Date(expires_at).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-normal px-2">
            Show this QR code or reservation code to the pharmacist at the counter. The pharmacy will scan it to verify and dispense your reserved medicine.
          </p>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-navy-900 hover:bg-navy-950 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
