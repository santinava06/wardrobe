"use client";
import { useState } from "react";
import { GarmentImage } from "@/components/garment-image";
import Link from "next/link";
import { Shuffle } from "lucide-react";
import type { RecommendationClothing } from "@/modules/closet/queries";
import { roulette } from "./roulette";

export function RoulettePanel({
  clothing,
}: {
  clothing: RecommendationClothing[];
}) {
  const [result, setResult] = useState<RecommendationClothing[] | null>(null);
  const [attempted, setAttempted] = useState(false);
  const [generation, setGeneration] = useState(0);
  function generate() {
    setResult(roulette(clothing));
    setAttempted(true);
    setGeneration((value) => value + 1);
  }
  return (
    <section className="panel roulette-panel">
      <div className="section-heading">
        <div>
          <h2>Ruleta de outfits</h2>
          <p className="panel-description">
            Combiná prendas disponibles. También reconoce nombres habituales en
            categorías personalizadas.
          </p>
        </div>
        <button className="button button--outline" onClick={generate}>
          <Shuffle size={17} />
          {attempted ? "Regenerar" : "Generar outfit"}
        </button>
      </div>
      {attempted && !result && (
        <p role="status">
          Necesitás una prenda superior, una inferior y calzado disponibles que
          compartan temporada. Revisá que las categorías personalizadas incluyan
          nombres como top, pantalón, calzado o abrigo.
        </p>
      )}
      {result && (
        <>
          <div className="roulette-items roulette-reveal" key={generation}>
            {result.map((item) => (
              <div key={item.id}>
                <div className="outfit-thumb">
                  <GarmentImage src={item.images[0] ? "/api/images/" + item.images[0].id + "?size=thumb" : undefined} category={item.category.parent?.name ?? item.category.name} alt="" sizes="160px" />
                </div>
                <p>{item.name}</p>
                <small>{item.category.name}</small>
              </div>
            ))}
          </div>
          <Link
            className="button button--primary"
            href={
              "/outfits/new?" +
              new URLSearchParams(
                result.map((item) => ["item", item.id]),
              ).toString()
            }
          >
            Guardar combinación
          </Link>
        </>
      )}
    </section>
  );
}
