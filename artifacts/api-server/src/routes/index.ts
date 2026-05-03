import { Router, type IRouter } from "express";
import healthRouter from "./health";
import conversationsRouter from "./conversations";
import messagesRouter from "./messages";
import settingsRouter from "./settings";

const router: IRouter = Router();

router.use(healthRouter);
router.use(conversationsRouter);
router.use(messagesRouter);
router.use(settingsRouter);

export default router;
