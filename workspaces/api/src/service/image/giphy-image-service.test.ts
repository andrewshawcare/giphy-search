import test from "node:test";
import assert from "node:assert";
import { GiphyImageService } from "./giphy-image-service.js";
import http from "node:http";
import net from "node:net";
import SuperTest from "supertest";
import { App } from "../../app.js";

async function withTestServer(
  body: unknown,
  testFn: (service: GiphyImageService) => Promise<void>,
  status = 200
) {
  const server = http.createServer((_req, res) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(typeof body === "string" ? body : JSON.stringify(body));
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as net.AddressInfo;
  try {
    await testFn(new GiphyImageService({
      key: "test_api_key",
      origin: `http://127.0.0.1:${port}`,
    }));
  } finally {
    server.close();
  }
}

test("GiphyImageService groups images by year", async () => {
  const mockResponse = {
    pagination: { count: 2 },
    data: [
      {
        title: "Unused field",
        import_datetime: "2025-01-01 12:00:00",
        images: {
          fixed_width: {
            url: "https://media.giphy.com/media/test1.gif"
          }
        }
      },
      {
        import_datetime: "2024-06-15 15:30:00",
        images: {
          fixed_width: {
            url: "https://media.giphy.com/media/test2.gif"
          }
        }
      }
    ]
  };

  await withTestServer(mockResponse, async (imageService) => {
    const result = await imageService.search({ query: "test" });

    assert.deepStrictEqual(result, {
      2025: ["https://media.giphy.com/media/test1.gif"],
      2024: ["https://media.giphy.com/media/test2.gif"]
    });
  });
});

test("GiphyImageService handles empty response", async () => {
  await withTestServer({ data: [] }, async (imageService) => {
    const result = await imageService.search({ query: "nonexistent" });
    assert.deepStrictEqual(result, {});
  });
});

const image = {
  import_datetime: "2024-02-29 12:00:00",
  images: { fixed_width: { url: "https://example.com/test.gif" } },
};

for (const [name, body, status] of [
  ["HTTP failure", { data: [], message: "test_api_key" }, 429],
  ["malformed JSON", "{", 200],
  ["missing data", { error: "test_api_key" }, 200],
  ["missing fixed width", { data: [image, { ...image, images: {} }] }, 200],
  ["non-string URL", { data: [{ ...image, images: { fixed_width: { url: 1 } } }] }, 200],
  ["invalid date", { data: [{ ...image, import_datetime: "2025-02-30 12:00:00" }] }, 200],
] as const) {
  test(`returns a safe 502 for a GIPHY ${name}`, async () => {
    await withTestServer(body, async (imageService) => {
      const app = App({ origin: "", imageService });
      const response = await SuperTest(app).get("/api/image/search/test");
      assert.strictEqual(response.status, 502);
      assert.deepStrictEqual(response.body, {});
    }, status);
  });
}
