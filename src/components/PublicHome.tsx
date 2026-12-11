import React from 'react';
import {
  Church,
  Calendar,
  Clock,
  MapPin,
  Phone,
  Mail,
  Users,
  HeartHandshake,
  Flame,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  SunMedium,
} from 'lucide-react';
import { CellSettings } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface PublicHomeProps {
  settings: CellSettings;
  onGoToLogin: () => void;
  onGoToDashboard: () => void;
  isLoggedIn: boolean;
}

export const PublicHome: React.FC<PublicHomeProps> = ({
  settings,
  onGoToLogin,
  onGoToDashboard,
  isLoggedIn,
}) => {
  return (
    <div className="min-h-screen bg-blue-50/30 flex flex-col selection:bg-blue-100 selection:text-blue-900">
      {/* Navigation Topbar */}
      <header className="sticky top-0 z-30 bg-blue-950/95 backdrop-blur-md text-white border-b border-blue-900 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-blue-900 flex items-center justify-center font-bold shadow-md">
              <Church className="w-6 h-6 text-blue-900" />
            </div>
            <div>
              <h1 className="font-display font-bold text-base sm:text-lg tracking-wide text-white">
                {settings.cellName}
              </h1>
              <p className="text-[11px] text-blue-200 font-medium">Cellule de Prière & Communion</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <PWAInstallButton variant="compact" />
            {isLoggedIn ? (
              <button
                onClick={onGoToDashboard}
                className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-md transition-all"
              >
                <span>Accéder au Tableau de bord</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={onGoToLogin}
                className="flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-950 font-bold text-xs sm:text-sm shadow-md transition-all"
              >
                <ShieldCheck className="w-4 h-4 text-blue-800" />
                <span>Espace responsable</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-blue-950 via-blue-900 to-blue-950 text-white py-16 sm:py-24 px-4 sm:px-8 overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-blue-200 uppercase tracking-widest">
            <Sparkles className="w-4 h-4 text-blue-300" />
            <span>Bienvenue dans notre cellule de prière</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            {settings.cellName}
          </h1>

          <p className="text-lg sm:text-2xl text-blue-100 font-light max-w-2xl mx-auto leading-relaxed">
            Une cellule de prière, de communion fraternelle et de croissance spirituelle.
          </p>

          <blockquote className="italic text-sm sm:text-base text-blue-100 max-w-xl mx-auto border-l-2 border-white pl-4 py-1 text-left bg-white/10 rounded-r-xl">
            {settings.verse}
          </blockquote>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <PWAInstallButton variant="primary" />
            <a
              href="#programme"
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-sm transition-all border border-white/20"
            >
              Voir les programmes
            </a>
            <button
              onClick={isLoggedIn ? onGoToDashboard : onGoToLogin}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-blue-50 text-blue-950 font-bold text-sm shadow-lg transition-all"
            >
              <span>Espace responsable</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Presentation & Mission Section */}
      <section className="py-16 px-4 sm:px-8 max-w-6xl mx-auto w-full space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h2 className="text-xs sm:text-sm font-bold tracking-widest text-blue-600 uppercase">
            Notre Mission
          </h2>
          <h3 className="text-2xl sm:text-3xl font-bold text-blue-950 font-display">
            Une communauté vivante unie par la foi et la prière
          </h3>
          <p className="text-blue-900/80 text-sm sm:text-base leading-relaxed">
            La cellule {settings.cellName || 'MAISON DE GRACE AZITO FERME'} est un espace de proximité chaleureux où chaque membre,
            visiteur et famille trouve écoute, amour fraternel et prière fervente.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white rounded-2xl border border-blue-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center mb-4">
              <Flame className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="text-lg font-bold text-blue-950 mb-2">Intercession & Prière</h4>
            <p className="text-sm text-blue-900/70 leading-relaxed">
              Nous portons les fardeaux les uns des autres et proclamons la victoire de Christ sur nos foyers, nos familles et notre quartier.
            </p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-blue-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center mb-4">
              <HeartHandshake className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="text-lg font-bold text-blue-950 mb-2">Communion Fraternelle</h4>
            <p className="text-sm text-blue-900/70 leading-relaxed">
              Partage de la parole, agapes fraternelles et accompagnement bienveillant de chaque âme vers l'affranchissement et la maturité.
            </p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-blue-100 shadow-xs hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-800 flex items-center justify-center mb-4">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <h4 className="text-lg font-bold text-blue-950 mb-2">Évangélisation & BACINTA</h4>
            <p className="text-sm text-blue-900/70 leading-relaxed">
              Gagner de nouvelles âmes au Seigneur et assurer le transport de tous nos frères, sœurs et enfants pour les cultes dominicaux.
            </p>
          </div>
        </div>
      </section>

      {/* Programme Section */}
      <section id="programme" className="py-16 px-4 sm:px-8 bg-blue-50/50 border-y border-blue-100">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-xs sm:text-sm font-bold tracking-widest text-blue-600 uppercase">
              Nos Réunions Régulières
            </h2>
            <h3 className="text-2xl sm:text-3xl font-bold text-blue-950 font-display">
              Programme Hebdomadaire
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Mercredi Card */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-blue-900 text-white rounded-xl">
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Tous les Mercredis</span>
                  <h4 className="text-xl font-bold text-blue-950">Réunion de Cellule & Prière</h4>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-blue-900 mb-4 bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                <Clock className="w-4 h-4 text-blue-600" />
                <span className="font-semibold text-blue-950">18h30 – 20h00</span>
                <span className="text-blue-300">·</span>
                <span>{settings.location || 'Azito Ferme'}</span>
              </div>
              <p className="text-sm text-blue-900/80 leading-relaxed mb-4">
                Louange, adoration, intercession fervente, méditation biblique partagée, accueil des nouveaux visiteurs et temps de prière personnalisée pour les malades et nécessiteux.
              </p>
              <div className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                <span>✓ Prise en charge des femmes, hommes, adolescents et enfants</span>
              </div>
            </div>

            {/* Dimanche Card */}
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-blue-100 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-blue-600 text-white rounded-xl">
                  <SunMedium className="w-6 h-6 text-white" />
                </div>
                <div>
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Tous les Dimanches</span>
                  <h4 className="text-xl font-bold text-blue-950">Culte Central & BACINTA</h4>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-blue-900 mb-4 bg-blue-50/50 p-3 rounded-xl border border-blue-100">
                <Clock className="w-4 h-4 text-blue-600" />
                <span className="font-semibold text-blue-950">07h30 – 11h30</span>
                <span className="text-blue-300">·</span>
                <span>Transport assuré par car BACINTA</span>
              </div>
              <p className="text-sm text-blue-900/80 leading-relaxed mb-4">
                Rassemblement dominical au temple avec l'ensemble du corps de Christ. La cellule organise le transport aller-retour via le système de navette BACINTA.
              </p>
              <div className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                <span>✓ Suivi attentif des anciennes et nouvelles personnes transportées</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact & Localisation */}
      <section className="py-16 px-4 sm:px-8 max-w-5xl mx-auto w-full">
        <div className="bg-blue-950 text-white rounded-3xl p-8 sm:p-12 shadow-xl border border-blue-900">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <span className="text-xs font-bold tracking-widest text-blue-300 uppercase">
                Rejoignez-nous
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold font-display">
                Vous avez besoin de prière ou désirez visiter notre cellule ?
              </h3>
              <p className="text-sm text-blue-100 leading-relaxed">
                Nos portes sont grandement ouvertes à toute personne en quête de paix, de délivrance et de fraternité en Jésus-Christ.
              </p>
              <div className="pt-2">
                <button
                  onClick={onGoToLogin}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-blue-50 text-blue-950 font-bold text-sm shadow-md transition-all"
                >
                  Accès Responsables & Rapports
                </button>
              </div>
            </div>

            <div className="space-y-4 bg-white/10 p-6 rounded-2xl border border-white/10 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-blue-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Localisation</p>
                  <p className="text-blue-100 text-xs">{settings.location}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-blue-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Téléphone</p>
                  <p className="text-blue-100 text-xs">{settings.contactPhone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-blue-300 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Courrier électronique</p>
                  <p className="text-blue-100 text-xs">{settings.contactEmail}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-blue-950 text-blue-200 py-8 px-4 sm:px-8 border-t border-blue-900 text-center text-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-display font-semibold">
            <Church className="w-4 h-4 text-white" />
            <span>{settings.cellName}</span>
          </div>
          <p>{settings.footerText}</p>
          <div className="text-[11px] text-blue-300">
            Plateforme de gestion PHP / MySQL &amp; React
          </div>
        </div>
      </footer>
    </div>
  );
};
