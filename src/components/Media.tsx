import Image from "next/image";

type MediaImageProps = {
  src: string;
  alt: string;
  ratio?: "16-9" | "4-3" | "3-4" | "4-5" | "1-1";
  sizes?: string;
  priority?: boolean;
  zoom?: boolean;
};

/** Responsive, optimised image inside a fixed aspect ratio frame. */
export function MediaImage({
  src,
  alt,
  ratio = "4-3",
  sizes = "(max-width: 980px) 100vw, 50vw",
  priority = false,
  zoom = false,
}: MediaImageProps) {
  return (
    <div className={`media ratio-${ratio} ${zoom ? "zoom" : ""}`.trim()}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} />
    </div>
  );
}
