const express = require("express");

const mainRouter = express.Router();

const userRouter = require("../routes/user.router");
const repoRouter = require("../routes/repo.router");
const issueRouter = require("../routes/issue.router");

mainRouter.get("/", (req, res) => {
  res.send("Welcome... ApnaGit Server :)");
});

mainRouter.use(userRouter);
mainRouter.use(repoRouter);
mainRouter.use(issueRouter);

module.exports = mainRouter;
