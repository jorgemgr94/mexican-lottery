import Image from "next/image";

export function AppIcon({ size = 44 }: { size?: number }) {
  return <Image src="/brand/loteria-mark.svg" width={size} height={size} alt="" unoptimized aria-hidden="true" />;
}
