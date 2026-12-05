import { useEffect, useMemo, useState } from "preact/hooks";
import salon from "../salon.json";
import { ManageBooking } from "./components/manage-booking";
import { BookingPage } from "./components/booking-page";
import { OwnerLogin } from "./components/owner-login";
import { AppContext } from "./context";
import { useAppState } from "./hooks/use-app";
import { useRouter } from "./hooks/use-router";
import { Sidebar } from "./components/sidebar";
import { Dashboard } from "./components/dashboard";
import { CalendarView } from "./components/calendar-view";
import { AppointmentList } from "./components/appointment-list";
import { AppointmentDetail } from "./components/appointment-detail";
import { ClientList } from "./components/client-list";
import { ClientDetail } from "./components/client-detail";
import { StaffList } from "./components/staff-list";
import { ServiceList } from "./components/service-list";
import { ProductList } from "./components/product-list";
import { ErrorBanner } from "./components/error-banner";

type Session = { owner: boolean; password_set: boolean };

export function App() {
  useEffect(() => { document.title = salon.name; }, []);
  if (/^\/book\/manage\/?$/.test(window.location.pathname)) return <ManageBooking />;
  return /^\/book\/?$/.test(window.location.pathname) ? <BookingPage /> : <OwnerEntry />;
}

/** Ask the server whether the owner is signed in; show the sign-in form until they are. */
function OwnerEntry() {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    fetch("/api/session").then((r) => r.json() as Promise<Session>).then(setSession).catch(() => setSession({ owner: false, password_set: true }));
  }, []);
  if (!session) return <div className="flex flex-1 items-center justify-center text-muted-foreground">Loading...</div>;
  if (!session.owner) return <OwnerLogin passwordSet={session.password_set} onSignedIn={() => setSession({ ...session, owner: true })} />;
  return <OwnerApp />;
}

function OwnerApp() {
  const isAgent = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.has("agent") || params.get("mode") === "agent";
  }, []);

  // The public salon footer (components/salon-info.tsx) is hidden while the owner's pages are open.
  useEffect(() => {
    document.documentElement.setAttribute("data-owner", "");
    return () => document.documentElement.removeAttribute("data-owner");
  }, []);

  useEffect(() => {
    if (isAgent) {
      document.documentElement.setAttribute("data-agent", "");
    }
  }, [isAgent]);

  const { view, id, navigate } = useRouter();
  const appState = useAppState(isAgent, navigate);

  useEffect(() => {
    if (view === "appointments" && id) {
      appState.selectAppointment(parseInt(id, 10));
    } else if (view === "clients" && id) {
      appState.selectClient(parseInt(id, 10));
    }
  }, [view, id]); // eslint-disable-line react-hooks/exhaustive-deps

  const renderMain = () => {
    if (view === "appointments" && id && appState.selectedAppointment) return <AppointmentDetail />;
    if (view === "clients" && id && appState.selectedClient) return <ClientDetail />;
    switch (view) {
      case "calendar": return <CalendarView />;
      case "appointments": return <AppointmentList />;
      case "clients": return <ClientList />;
      case "staff": return <StaffList />;
      case "services": return <ServiceList />;
      case "products": return <ProductList />;
      default: return <Dashboard />;
    }
  };

  return (
    <AppContext.Provider value={appState}>
      <div className="flex h-[calc(100dvh-var(--demo-banner-height))] flex-col overflow-hidden md:flex-row">
        <Sidebar currentView={view} />
        <main className="min-h-0 min-w-0 flex-1 overflow-auto bg-background">
          {appState.loading ? (
            <div className="flex h-full items-center justify-center text-muted-foreground">Loading...</div>
          ) : (
            renderMain()
          )}
        </main>
      </div>
      <ErrorBanner />
    </AppContext.Provider>
  );
}
