import { SocialLinks } from "@/components/social-links";

export function StoreTopBar({ homeBand = false }: { homeBand?: boolean }) {
  return (
    <div
      className={
        homeBand ? "store-top-bar store-top-bar--home" : "store-top-bar"
      }
    >
      <div className="store-top-bar__inner">
        <p className="store-top-bar__tagline">Ebooks · notebooks · read online</p>
        <SocialLinks />
      </div>
    </div>
  );
}