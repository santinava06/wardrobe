export function FormSkeleton({ title = "Cargando formulario" }: { title?: string }) {
  return <div className="form-skeleton content-form" role="status" aria-label={title}><div className="skeleton form-skeleton-title" />{Array.from({ length: 4 }, (_, index) => <div className="skeleton form-skeleton-field" key={index} />)}<div className="skeleton form-skeleton-button" /></div>;
}

export function DetailSkeleton() {
  return <div className="detail-skeleton" role="status" aria-label="Cargando prenda"><div className="skeleton detail-skeleton-back" /><div className="skeleton detail-skeleton-title" /><div className="detail-grid"><div className="skeleton detail-skeleton-photo" /><div className="skeleton detail-skeleton-info" /></div></div>;
}
