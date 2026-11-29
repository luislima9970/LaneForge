import { renderPage } from "./page-registry";

export default function App() {
    return renderPage(window.location.pathname);
}