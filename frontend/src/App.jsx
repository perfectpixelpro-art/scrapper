import { useEffect, useState } from "react";
import Login from "./pages/Login";
import Crm from "./pages/Crm";
import { api, auth } from "./lib/api";

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  // On load, if a token exists, validate it against the API.
  useEffect(() => {
    if (!auth.token) {
      setBooting(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => auth.clear())
      .finally(() => setBooting(false));
  }, []);

  function handleSignOut() {
    auth.clear();
    setUser(null);
  }

  if (booting) {
    return <div className="app-boot">Loading…</div>;
  }

  if (!user) return <Login onSuccess={setUser} />;
  return <Crm user={user} onSignOut={handleSignOut} />;
}
