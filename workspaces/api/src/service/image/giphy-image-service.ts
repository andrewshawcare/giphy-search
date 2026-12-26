import { compile } from "schema-once";
import type { Configuration } from "../../configuration.js";
import searchSchema from "../../schemas/giphy-search.schema.json" with { type: "json" };
import {
  ImageSearchError,
  type ImagesByYear,
  type ImageService,
  type SearchParameters,
} from "./image-service.js";

const checkSearch = compile(searchSchema, {
  formats: {
    // Round-trip GIPHY's UTC timestamps to reject impossible dates like February 30.
    "giphy-timestamp": (value: string) => {
      const iso = value.replace(" ", "T") + ".000Z";
      const date = new Date(iso);
      return Number.isFinite(date.getTime()) && date.toISOString() === iso;
    },
  },
});

export class GiphyImageService implements ImageService {
  private readonly configuration: Configuration["giphy"];

  constructor(configuration: Configuration["giphy"]) {
    this.configuration = configuration;
  }

  async search({ query }: SearchParameters): Promise<ImagesByYear> {
    const url = new URL("/v1/gifs/search", this.configuration.origin);
    url.searchParams.set("api_key", this.configuration.key);
    url.searchParams.set("q", query);

    const response = await fetch(url).catch(() => undefined);
    if (!response?.ok) {
      await response?.body?.cancel();
      throw new ImageSearchError("GIPHY request failed");
    }

    const payload: unknown = await response.json().catch(() => undefined);
    const result = checkSearch(payload);
    if (result.issues) throw new ImageSearchError("Invalid GIPHY response");

    const images: ImagesByYear = {};
    for (const image of result.value.data) {
      const year = Number(image.import_datetime.slice(0, 4));
      (images[year] ??= []).push(image.images.fixed_width.url);
    }
    return images;
  }
}
