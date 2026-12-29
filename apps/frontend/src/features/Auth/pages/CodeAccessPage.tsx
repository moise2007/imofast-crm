
import { Navigate } from 'react-router-dom';
import { useSession } from '../../../store/auth.store';
import { accessService } from '../../../services/auth.service';
import InputCode from "../../../design-system/components/input/inputCode";
import Logo from "../../../design-system/components/Logo/logo";
import BrandMotionLayout from "../../../design-system/Layouts/BrandMotionLayout";
import { useAccessCode } from "../hooks/useAccessCode";
import background from "../../../assets/images/terrain.png";

export default function CodeAccesPage() {
    const {
        nom,
        code,
        isView,
        isLoading,
        textError,
        handleChangeValue,
        toggleView,
    } = useAccessCode();

    const session = useSession();
    if (!session.ready) return <Navigate to="/" replace />;
    if (!session.token) return <Navigate to="/auth" replace />;
    if (!session.user?.isApproved) return <Navigate to="/wait-approved" replace />;
    if (session.unlocked) return <Navigate to="/dashboard" replace />;
    return (
        <BrandMotionLayout 
        backgroundImage={background}
        leftStats={[
        {
            label: "Logements disponibles",
            value: 700,
            suffix: "+",
        },
        {
            label: "Bailleurs inscrits",
            value: 400,
            suffix: "+",
        },
    ]}
    rightStats={[
        {
            label: "Locataires actifs",
            value: 2000,
            suffix: "+",
        },
        {
            label: "Agences immobilières",
            value: 100,
            suffix: "+",
        },
    ]}
    >
            <main className="
                mx-auto
                w-full max-w-md
                rounded-3xl
                border border-border-subtle
                bg-surface
                shadow-[0_20px_60px_rgba(15,23,42,0.08)]
                px-5 py-10
                sm:px-8 sm:py-12
            ">
                <header className="mb-10 flex flex-col items-center text-center">
                    <div className="mb-7">
                        <Logo />
                    </div>

                    <p className="
                        mt-2
                        text-xl sm:text-2xl
                        font-semibold
                        text-primary-strong
                    ">
                        {nom}
                    </p>

                    <p className="
                        mt-4 max-w-sm
                        text-sm sm:text-base
                        leading-relaxed
                        text-text-secondary
                    ">
                        {session.pinMode === 'setup' ? "Choisissez votre code d’accès personnel à six chiffres." : "Saisissez votre code d’accès à six chiffres pour retrouver votre espace de travail."}
                    </p>
                </header>

                <section className="space-y-6">
                    <div className="space-y-3">
                        <InputCode
                            length={6}
                            value={code}
                            isView={isView}
                            label="Votre code d'accès"
                            textError={textError}
                            onChangeValue={handleChangeValue}
                        />

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={toggleView}
                                disabled={isLoading}
                                className="
                                    text-sm font-medium
                                    text-primary
                                    transition-colors
                                    hover:text-primary-strong
                                    disabled:opacity-50
                                "
                            >
                                {isView ? "Masquer le code" : "Afficher le code"}
                            </button>
                        </div>

                        {isLoading && (
                            <div className="
                                flex items-center justify-center gap-2
                                text-sm text-text-secondary
                            ">
                                <span className="
                                    h-4 w-4
                                    animate-spin
                                    rounded-full
                                    border-2 border-primary
                                    border-t-transparent
                                " />
                                Vérification de votre code...
                            </div>
                        )}
                    </div>

                    <div className="
                        flex items-center justify-center gap-2
                        text-xs sm:text-sm
                        text-text-muted
                    ">
                        <span className="text-success">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <rect x="3" y="11" width="18" height="11" rx="2" />
                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                            </svg>
                        </span>

                        <span>Votre code reste confidentiel.</span>
                    </div>
                </section>

                <footer className="
                    mt-10 pt-6
                    border-t border-border-subtle
                    text-center
                ">
                    <button className="mb-4 text-sm text-primary" onClick={() => void accessService.logout()}>Changer de compte</button>
                    <p className="text-xs text-text-muted">
                        Accès sécurisé · ImoFast CRM
                    </p>
                </footer>
            </main>
        </BrandMotionLayout>
    );
}
