import type { Metadata } from "next";
import { Gallery } from "./Gallery";

export const metadata: Metadata = {
  title: "Components · Home Redesign Prototype",
};

export default function ComponentsPage() {
  return <Gallery />;
}
