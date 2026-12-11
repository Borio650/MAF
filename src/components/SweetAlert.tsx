import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

interface AlertOptions {
  title: string;
  text?: string;
  icon?: 'success' | 'warning' | 'error' | 'info';
  showCancelButton?: boolean;
  confirmButtonText?: string;
  cancelButtonText?: string;
  confirmButtonColor?: string;
}

interface ToastOptions {
  title: string;
  type?: 'success' | 'warning' | 'error' | 'info';
  duration?: number;
}

interface SweetAlertContextType {
  fire: (options: AlertOptions) => Promise<{ isConfirmed: boolean }>;
  toast: (options: ToastOptions) => void;
}

const SweetAlertContext = createContext<SweetAlertContextType | null>(null);

export const SweetAlertProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    options: AlertOptions;
    resolve: (value: { isConfirmed: boolean }) => void;
  } | null>(null);

  const [toasts, setToasts] = useState<Array<{ id: number; title: string; type: string }>>([]);

  const fire = (options: AlertOptions): Promise<{ isConfirmed: boolean }> => {
    return new Promise((resolve) => {
      setModalState({
        isOpen: true,
        options: {
          confirmButtonText: 'OK',
          cancelButtonText: 'Annuler',
          confirmButtonColor: '#1E3A8A',
          ...options,
        },
        resolve,
      });
    });
  };

  const toast = ({ title, type = 'success', duration = 3500 }: ToastOptions) => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  };

  const handleConfirm = () => {
    if (modalState) {
      modalState.resolve({ isConfirmed: true });
      setModalState(null);
    }
  };

  const handleCancel = () => {
    if (modalState) {
      modalState.resolve({ isConfirmed: false });
      setModalState(null);
    }
  };

  return (
    <SweetAlertContext.Provider value={{ fire, toast }}>
      {children}

      {/* Floating Toasts container in Blue & White */}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-center justify-between p-3.5 rounded-xl shadow-lg border border-blue-200 bg-white text-blue-950 backdrop-blur-md transition-all duration-300 transform translate-y-0"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
              <span className="text-sm font-semibold text-blue-950">{t.title}</span>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-blue-400 hover:text-blue-900 p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {/* SweetAlert2 style Modal in Blue & White */}
      {modalState && modalState.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-blue-950/60 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-blue-100 p-6 text-center transform transition-all scale-100">
            {/* Icon */}
            <div className="mx-auto mb-4 flex items-center justify-center w-16 h-16 rounded-full bg-blue-50 text-blue-700">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <h3 className="text-xl font-bold text-blue-950 mb-2">
              {modalState.options.title}
            </h3>

            {modalState.options.text && (
              <p className="text-sm text-blue-800/80 mb-6 leading-relaxed">
                {modalState.options.text}
              </p>
            )}

            <div className="flex items-center justify-center gap-3 mt-6">
              {modalState.options.showCancelButton && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-5 py-2.5 text-sm font-semibold text-blue-900 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors"
                >
                  {modalState.options.cancelButtonText}
                </button>
              )}
              <button
                type="button"
                onClick={handleConfirm}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition-colors"
              >
                {modalState.options.confirmButtonText}
              </button>
            </div>
          </div>
        </div>
      )}
    </SweetAlertContext.Provider>
  );
};

export const useSweetAlert = () => {
  const context = useContext(SweetAlertContext);
  if (!context) {
    throw new Error('useSweetAlert must be used within a SweetAlertProvider');
  }
  return context;
};
