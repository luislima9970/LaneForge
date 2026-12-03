import "./CardFace.css";

type CardFaceProps = {
    name: string;
    imageUrl: string;
};

export function CardFace({ name, imageUrl }: CardFaceProps) {
    return (
        <span className="card-face">
            <img src={imageUrl} alt={name} draggable={false} />
            <img src="/outlines/card-outline.svg" alt="" draggable={false} />
        </span>
    );
}

