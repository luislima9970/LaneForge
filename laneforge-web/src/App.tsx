import { renderPage } from "./page-registry";
import { ScreenTransition } from "./effects/ScreenTransition";
import { useScreenTransitions } from "./hooks/useScreenTransition";

export default function App() {
    const { pathname, transition, navigate } = useScreenTransitions();

    function handleRoomCreated(roomId: string) {
        navigate(`/rooms/${encodeURIComponent(roomId)}`);
    }

    return (
        <>
            {renderPage(pathname, {
                onRoomCreated: handleRoomCreated,
                transitioning: transition !== null,
            })}

            {transition && <ScreenTransition {...transition} />}
        </>
    );
}

