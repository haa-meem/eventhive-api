import { Router } from "express";

import { signupController } from "./auth.controller";

const router = Router();

// Signup route
router.post("/signup", signupController);

export default router;
