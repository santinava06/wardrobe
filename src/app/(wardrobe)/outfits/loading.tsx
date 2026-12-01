export default function OutfitsLoading() {
  return <div className="loading loading-outfits" role="status" aria-label="Cargando outfits">{Array.from({ length: 3 }, (_, index) => <div className="skeleton skeleton-outfit" key={index} />)}</div>;
}
