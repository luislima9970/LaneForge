import { pageRegistry } from "./page-registry";

export default function App() {
    const Page = pageRegistry.get(window.location.pathname);

    if (Page === undefined) {
        return (
            <main>
                <h1>Page not found</h1>
            </main>
        );
    }

    return <Page />;
}