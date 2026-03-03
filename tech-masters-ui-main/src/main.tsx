import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
// ✅ 1. Import Google Provider
import { GoogleOAuthProvider } from '@react-oauth/google';

// ✅ 2. Tumhara Google Client ID
const GOOGLE_CLIENT_ID = "1049532354438-bphchpmeam4057huvc5vice3rvpkrbsj.apps.googleusercontent.com";

createRoot(document.getElementById("root")!).render(
  // ✅ 3. App ko Provider se wrap kar diya
  <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
    <App />
  </GoogleOAuthProvider>
);