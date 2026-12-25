import Express from "express";
import { ImageSearchError, type ImageService } from "../../service/image/image-service.js";

export function ImageSearchRouter({
  imageService,
}: {
  imageService: ImageService;
}) {
  const router = Express.Router();

  router.get("/:query", async (req, res, next) => {
    try {
      res.send(await imageService.search({ query: req.params.query }));
    } catch (error) {
      if (error instanceof ImageSearchError) {
        res.status(502).json({});
      } else {
        next(error);
      }
    }
  });

  return router;
}
