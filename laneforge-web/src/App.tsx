import LoginPage from "./pages/LoginPage";
import RoomTestPage from "./pages/RoomTestPage";

export default function App() {
    return window.location.pathname === "/test-room"
        ? <RoomTestPage />
        : <LoginPage />;
}

