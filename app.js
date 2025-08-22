 const http = require("http");
const https = require("https");

function getPageSource(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (resp) => {
            let rawData = "";

            // streaming chunks
            resp.on("data", (piece) => {
                rawData += piece;
            });

            // once it's done, give back the HTML
            resp.on("end", () => {
                resolve(rawData);
            });

        }).on("error", (err) => {
            console.error("Something went wrong fetching page:", err);
            reject(err);
        });
    });
}

function scrapeStories(html) {
    let foundStories = [];
    const storyRegex = /<a[^>]*href="(https:\/\/time\.com\/\d+[^"]*)"[^>]*>(.*?)<\/a>/g;
    
    let match;
    while ((match = storyRegex.exec(html)) !== null) {
        let url = match[1];
        let headline = match[2]
            .replace(/<[^>]+>/g, "")  // strip HTML tags
            .replace(/\s+/g, " ")     // normalize weird spaces
            .trim();

        if (headline && url && !foundStories.some(st => st.url === url)) {
            foundStories.push({ title: headline, url });
        }

        if (foundStories.length >= 6) {
            break;
        }
    }
    return foundStories;
}


// super basic server
const server = http.createServer(async (req, res) => {
    if (req.url === "/getTimeStories" && req.method === "GET") {
        try {
            // grab homepage
            const homepage = await getPageSource("https://time.com");

            // extract stories
            const latestStories = scrapeStories(homepage);

            res.writeHead(200, { "Content-Type": "application/json" });
            res.end(JSON.stringify(latestStories, null, 2));
        } catch (err) {
            res.writeHead(500, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "oops, couldn't fetch stories" }));
        }
    } else {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Not Found" }));
    }
});

// sticking with port 3000 because it's easy to remember
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`🚀 Server running at: http://localhost:${PORT}/getTimeStories`);
});

