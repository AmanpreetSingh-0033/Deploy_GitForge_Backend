const express = require("express");

const dotenv = require("dotenv").config();

const cors = require("cors");
const mongoose = require("mongoose");

const bodyParser = require("body-parser");

const http = require("http");
const { Server } = require("socket.io");

const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const mainRouter = require("./routes/main.router.js");

const { initRepo } = require("./controllers/init.js");
const { addRepo } = require("./controllers/add");
const { commitRepo } = require("./controllers/commit");
const { pushRepo } = require("./controllers/push");
const { pullRepo } = require("./controllers/pull");
const { revertRepo } = require("./controllers/revert");

yargs(hideBin(process.argv))
  // command to start the server
  .command("start", "Start the Server", {}, startServer)

  // initialised command
  .command("init", "command to INITIALISE the Repository", {}, initRepo)

  // command to add files in staging area
  .command(
    "add <file>",
    "command to ADD files in staging area",
    (yargs) => {
      yargs.positional("file", {
        describe: " :  File_Name (that you want to add to staging area)",
        type: "string",
      });
    },
    (argv) => {
      addRepo(argv.file);
    }
  )

  // command to commit all the staged files
  .command(
    "commit <message>",
    "command to COMMIT the files of staging area",
    (yargs) => {
      yargs.positional("message", {
        describe:
          " :  Commit_Message (need a message with command to specify the commit)",
        type: "string",
      });
    },
    (argv) => {
      commitRepo(argv.message);
    }
  )

  //  command to push the commits to the cloud i.e. AWS_S3_BUCKET
  .command("push", "command to PUSH the committs to S3", {}, pushRepo)

  // command to pull the all the commits from the AWS_S3_BUCKET
  .command("pull", "command to PULL the commits from S3", {}, pullRepo)

  // command to revert back to any specific commit
  .command(
    "revert <commitId>",
    "command to REVERT to a specific commit (with commit ID)",
    (yargs) => {
      yargs
        .positional("commitId", {
          describe: " : Commit_Id (specify commit ID to revert to)",
          type: "string",
        })
        .option("subfolder", {
          alias: "s",
          type: "boolean",
          describe:
            "Restore files into a subfolder instead of overwriting root files",
          default: false,
        });
    },
    (argv) => {
      revertRepo(argv.commitId, argv.subfolder);
    }
  )

  .demandCommand(1, "You need at least one command")
  .help().argv;

//
function startServer() {
  const app = express();

  if (!process.env.PORT) {
    console.log("Not get port from .env file------using localPort : 3000");
  }

  const port = process.env.PORT || 3000;

  app.use(bodyParser.json());
  app.use(express.json());

  const mongoURI = process.env.MONGODB_URI;
  mongoose
    .connect(mongoURI)
    .then(() => console.log("MONGO_DB Connected :) "))
    .catch((err) =>
      console.log("ERROR in setting connection with mongoDB : ", err)
    );

  app.use(cors({ origin: "*" }));

  app.use("/", mainRouter); ////   Api routing

  const user = "test";
  const httpServer = http.createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on("joinRoom", (userID) => {
      user = userID;
      console.log("=====");
      console.log(user);
      console.log("=====");
      socket.join(userID);
    });
  });

  const db = mongoose.connection;

  db.once("open", async () => {
    console.log("CRUD operations called");
    // CRUD operations
  });

  httpServer.listen(port, () => {
    console.log(`Server is running on PORT ${port}`);
  });
}
