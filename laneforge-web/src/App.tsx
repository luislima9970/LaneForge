import { renderPage } from "./page-registry";
import { ScreenTransition } from "./effects/ScreenTransition";
import { useScreenTransitions } from "./hooks/useScreenTransition";

export default function App() {
    const { pathname, transition, navigate } = useScreenTransitions();

    return (
        <>
            {renderPage(pathname, {
                navigate,
                transitioning: transition !== null,
            })}

            {transition && <ScreenTransition {...transition} />}
        </>
    );
}

