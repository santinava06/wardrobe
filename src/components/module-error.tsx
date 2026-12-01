"use client";

export function ModuleError({ title, description, retry }: { title: string; description: string; retry: () => void }) {
  return <section className="empty content-standard" role="alert"><h1>{title}</h1><p>{description}</p><button className="button button--primary" type="button" onClick={retry}>Reintentar</button></section>;
}
