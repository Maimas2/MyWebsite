const express = require("express");
const fs = require("fs");
const bodyParser = require("body-parser");
const path = require("path");
const https = require("https");

const aiDetect = require("./ai-detect");

const app = express();
const ews = require("express-ws")(app);
var port = 3010;

var listOfSubdomainFiles = [];

var namesFile = require("./names");
var useragent = require("express-useragent");
app.use(namesFile.app);

var textParse = bodyParser.text();
app.use(textParse);

var jsonParse = bodyParser.json();
app.use(jsonParse);

app.use(useragent.express());

app.use(checkForAiReferral);

process.on("SIGTERM", receivedKillSignal);
process.on("SIGINT", receivedKillSignal);

function checkForAiReferral(req, res, next) {
    if (aiDetect.detectAIReferral(req.protocol + "://" + req.get("host") + req.originalUrl).isAI) {
        res.redirect("https://alex-seltzer.com/ai-rejection");
    } else {
        next();
    }
}

var sdl = fs.readFileSync("./subdomains.txt", "utf8");
const pw = fs.readFileSync("./files-pw.txt", "utf-8").replaceAll("\n", "");
var l = sdl.split("\n");

const mobileCssTxt = fs.readFileSync("./mobilecss.css", "utf-8");
const ignoredArtists = fs.readFileSync("./excludedartists.txt", "utf-8").split("\n");

var lastListenedSong = "Nothing yet!";

for (var i = 0; i < l.length; i++) {
    let b = l[i].split("#")[0].trim();
    let bs = b.split("  ");
    if (b.trim() == "") continue;
    try {
        let code = bs[0];
        bs = bs.slice(1, bs.length);
        if(code == "s") {
            if (process.argv.length > 2 && bs[1] != process.argv[2]) {
                port += 1;
                continue;
            }
            var tf = require(`./${bs[1]}/index`);
            tf.name = bs[0];
            listOfSubdomainFiles.push(tf);
            tf.startUpFunction();
            var tapp = tf.app;
            port += 1;
            tapp.listen(port);
            console.log(`${bs[0]} (${code}) is listening on port ${port}`);
        } else if(code == "p") {
            var tf = require(`./${bs[1]}/index`);
            tf.name = bs[0];
            listOfSubdomainFiles.push(tf);
            tf.startUpFunction();
            // tf.app.listen(3000);
            app.use(`/${bs[0]}`, tf.app);
            console.log(`${bs[0]} (${code}) is listening on port ${3000}`);
        } else {
            console.warn(`Found unknown code '${code}', skipping`)
        }
    } catch (e) {
        console.warn(`Error in hosting subdomain ${bs[0]}, skipping...`);
        console.warn(e);
        port += 1;
    }
}

// var countdownApp = express();

// countdownApp.use(checkForAiReferral);

// countdownApp.get("/", (req, res) => {
//     res.sendFile("/timer.html", { root: __dirname });
// });

// countdownApp.listen(3101);
// console.log("Coundown is listening on port 3101");

var rngApp = express();

rngApp.use(checkForAiReferral);

rngApp.get("/cmu.ttf", (req, res) => {
    res.sendFile("./mun/fonts/cmunrm.ttf", { root: __dirname });
});

rngApp.get("/jquery.js", (req, res) => {
    res.type("js");
    res.sendFile("./mun/lib/jquery-3.7.1.min.js", { root: __dirname });
});

rngApp.get("/{:num}", (req, res) => {
    res.sendFile("/rng.html", { root: __dirname });
});

rngApp.listen(3102);
console.log("RNG is listening on port 3102");

// -------------------------------------------------

var redirectApp = express();

redirectApp.use(checkForAiReferral);

redirectApp.get("/", (req, res) => {
    res.redirect("https://forms.gle/koTBZjKeBYBEanbM8");
});

redirectApp.listen(3103);
console.log("Custom redirect is listening on port 3102");

var listpw = null;

if (fs.existsSync("./listpw.txt")) {
    var d = fs.readFileSync("./listpw.txt", "utf-8");
    listpw = d.replaceAll("\n", "");
} else {
    console.warn("Could not find listpw.txt!!!");
}

app.get("/ComputerModernSerif.ttf", (req, res) => {
    res.sendFile("./mun/fonts/cmunrm.ttf", { root: __dirname });
});

// app.get("/mun", (req, res) => {
//     res.redirect("https://mun.alex-seltzer.com");
// });

let licenseText = fs.readFileSync("./LICENSE").toString();

app.get("/LICENSE", (req, res) => {
    res.type("js"); // To display as monospaced font
    res.send(licenseText);
});

app.get("/cmu.ttf", (req, res) => { // Sorry, my font and asset distribution methods are a clusterfuck
    res.sendFile("./mun/fonts/cmunrm.ttf", { root: __dirname });
});

app.get("/jquery.js", (req, res) => {
    res.sendFile("./mun/lib/jquery-3.7.1.min.js", { root: __dirname });
});

app.get("/aws", (req, res) => {
    res.sendFile("./aws.html", { root: __dirname });
});

app.get("/ai-rejection", (req, res) => {
    res.sendFile("./ai-rejection.html", { root: __dirname });
});

var listsToSend = [];

var blockedIps = [];
var messagesSent = []; // NOT kept in sync with the above array

function useragentToString(ua, req) { // Custom function to id a device based on certain immutable characteristics
    return `${ua.os} ${ua.browser} ${ua.isMobile ? "isMobile" : "isNotMobile"} ${req.headers["x-forwarded-for"]}`;
}

if (fs.existsSync("./saves/blocked_ips.txt")) {
    var d = fs.readFileSync("./saves/blocked_ips.txt", "utf-8");

    blockedIps = d.split("\n");
}

if (fs.existsSync("./saves/messages_sent.txt")) {
    var d = fs.readFileSync("./saves/messages_sent.txt", "utf-8");

    messagesSent = d.split("\n");
}

// app.get("/static.png", (req, res) => {
//     res.sendFile("/static.png", {root: __dirname});
// })

fs.readdirSync(path.join(__dirname, "/images")).forEach((f) => {
    app.get(`/images/${f}`, (req, res) => {
        res.sendFile(`/images/${f}`, { root: __dirname });
    });
    console.log(`  Listening for ${f}...`);
});

app.get("/game", (req, res) => {
    res.sendFile("/game.html", { root: __dirname });
});

app.get("/blocks", (req, res) => {
    res.sendFile("/blocks.html", { root: __dirname });
});

app.get("/files/Blocks.8xp", (req, res) => {
    res.sendFile("/blocks/Blocks.8xp", { root: __dirname });
});

app.get("/files/Blocks.c", (req, res) => {
    res.sendFile("/blocks/Blocks.c", { root: __dirname });
});

app.get("/annoyinglist", (req, res) => {
    fs.readdirSync(path.join(__dirname, "/newmessages")).forEach((f) => {
        let s = fs.readFileSync(path.join(__dirname, "/newmessages", f)).toString();
        if (s.length) {
            listsToSend.push(s);
            fs.unlinkSync(path.join(__dirname, "/newmessages", f));
        }
    });

    if (req.url.includes(listpw) && req.url.includes("&all") && listpw != null) {
        res.send(`[${listsToSend.join(", ")}]`);
    } else if (req.url.includes(listpw) && listpw != null) {
        if (listsToSend.length) {
            res.send(listsToSend.pop());
        } else {
            res.send("");
        }
    } else {
        res.send("Invalid identification");
    }
});

app.get("/messagessent", (req, res) => {
    if (req.url.includes(listpw) && listpw != null) {
        res.send(`[${messagesSent.join("\n")}]`);
    } else {
        res.send("Invalid identification");
    }
});

app.post("/appendtoannoyinglist", (req, res) => {
    var u = useragentToString(req.useragent, req);
    if (blockedIps.includes(u) && (!req.url.includes(pw))) {
        res.send("This device is blocked.");
    } else {
        if (req.body.data.length > 512) {
            res.send("Message too long.");
            return;
        }
        listsToSend.unshift(req.body.data);
        if (!req.url.includes(pw)) blockedIps.push(u);
        messagesSent.push(req.body.data);
        res.send("Appended.");
    }
});

app.post("/appendtoannoyinglistoverride", (req, res) => { // Appends even if device is blocked BUT requires password
    if (req.url.includes(pw)) {
        listsToSend.unshift(req.body.data);
        messagesSent.push(req.body.data);
        res.send("Appended.");
    } else {
        res.send("Invalid authentication.");
    }
});

app.get("/annoyme", (req, res) => {
    var u = useragentToString(req.useragent, req);
    if (blockedIps.includes(u)) {
        //res.sendFile("./annoyme-refusal.html", {root: __dirname});
        res.redirect("/annoyme-refusal");
    } else {
        res.sendFile("./annoyme.html", { root: __dirname });
    }
});

app.get("/annoyme-refusal", (req, res) => {
    res.sendFile("./annoyme-refusal.html", { root: __dirname });
});

let ogText = fs.readFileSync("./index.html").toString();

let currentQuote = fs.readFileSync("./currentquote.txt").toString().replaceAll("\n", "");
let favSong = fs.readFileSync("./favsong.txt").toString().replaceAll("\n", "");

app.post("/setcurrentquote", (req, res) => {
    console.log(req.body);
});

app.get("/human.json", (req, res) => {
    res.type("application/json");
    res.sendFile("./human.json", {root: __dirname});
});

app.get("/ai", (req, res) => {
    res.redirect("https://libre.fm/ai");
});

app.get("/", (req, res) => {
    let toSend = ogText;
    toSend = toSend.replace("<!-- %QUOTE -->", currentQuote);
    toSend = toSend.replace("<!-- %FAVSONG -->", favSong);
    toSend = toSend.replace("<!-- %LASTSONG -->", lastListenedSong);

    if (req.useragent.isMobile) {
        toSend = toSend.replace("/* %MOBILE CSS */", mobileCssTxt);
    }

    res.type("html");
    res.send(toSend);
});

app.get("/feed.xml", (req, res) => {
    res.sendFile("./feed.xml", { root: __dirname });
});

// app.get("/infinitewordle", (req, res) => {
//     res.sendFile("./infinitewordle.html", { root: __dirname });
// });

app.get("/lib/jquery.js", (req, res) => {
    res.type(".js");
    res.sendFile("./mun/lib/jquery-3.7.1.min.js", { root: __dirname });
});

app.use(function(req, res, next) {
    res.send("404 couldn't find that page :(");
});

app.listen(3000, () => {
    console.log(`Listening on port 3000`);
});

// Set up last-song watcher
function checkLastSong() {
    if (!process.env.IS_PROD_ENV) return;
    let lastCurrentSong = lastListenedSong;
    try {
        let options = {
            host: "libre.fm",
            path: "/2.0/?method=user.getrecenttracks&user=alexseltzer&format=json&limit=5"
        };

        let checkSong = https.get(options, function(res) {
            let buildingBody = [];
            res.on("data", function(chunk) {
                buildingBody.push(chunk);
            }).on("end", function() {
                let finalBody = String(Buffer.concat(buildingBody));
                var finalJson = null;
                try {
                    finalJson = JSON.parse(finalBody);
                } catch (e) {
                    console.warn("Error:");
                    console.warn(e);
                    lastListenedSong = lastCurrentSong;
                    return;
                }
                let recentTracks = finalJson["recenttracks"]["track"];

                lastListenedSong = "Nothing yet!";

                recentTracks.some((tr) => {
                    console.log(tr.artist);
                    if (!ignoredArtists.includes(tr.artist["#text"])) {
                        lastListenedSong = `${tr.name}, by ${tr.artist["#text"]}`;
                        console.log(lastListenedSong);
                        return true;
                    }
                    return false;
                });
            }).on("error", function(e) {
                console.warn("Uh oh error in song checking:");
                console.warn(e);
                lastListenedSong = lastCurrentSong;
                return;
            });
        }).on("error", function(e) {
            console.warn("Uh oh error in https requesting libre.fm");
            console.warn(e);
        });
    } catch (e) {
        console.warn("Uh oh error in song checking:");
        console.warn(e);
        lastListenedSong = lastCurrentSong;
    }
}

checkLastSong();

setInterval(checkLastSong, 1000 * 60 * 3); // Update last listened song every three minutes

function receivedKillSignal() {
    console.log("Shutting down...");

    for (fi in listOfSubdomainFiles) {
        let f = listOfSubdomainFiles[fi];
        if (f.shutDownFunction) {
            console.log(" -  Shutting down " + f.name + "...");
            f.shutDownFunction();
        }
    }

    let d = blockedIps.join("\n");
    fs.writeFileSync("./saves/blocked_ips.txt", d, "utf-8", (error) => {
        if (error) console.log(error);
    });

    let dd = messagesSent.join("\n");
    fs.writeFileSync("./saves/messages_sent.txt", dd, "utf-8", (error) => {
        if (error) console.log(error);
    });

    process.exit(0);
}
