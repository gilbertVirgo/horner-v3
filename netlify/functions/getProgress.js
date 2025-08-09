const { MongoClient } = require("mongodb");

// Import the plan data (we'll need to recreate it since we can't import ES modules in Node.js)
const plan = require("./data/plan.js");

// Function to convert index to book and chapter
function indexToChapter(planIndex, chapterIndex) {
	if (planIndex < 0 || planIndex >= plan.length) {
		return null;
	}

	const section = plan[planIndex];
	let currentChapter = 0;

	for (const [bookName, chapterCount] of section) {
		if (chapterIndex < currentChapter + chapterCount) {
			const chapter = chapterIndex - currentChapter + 1;
			return `${bookName} ${chapter}`;
		}
		currentChapter += chapterCount;
	}

	return null;
}

let cachedClient = null;

async function connectToDatabase() {
	if (cachedClient) {
		return cachedClient;
	}

	const client = new MongoClient(process.env.MONGO_URI);
	await client.connect();
	cachedClient = client;
	return client;
}

exports.handler = async (event, context) => {
	try {
		// Get the name parameter from query string
		const name = event.queryStringParameters?.name;

		if (!name) {
			return {
				statusCode: 400,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({ error: "Name parameter is required" }),
			};
		}

		// Connect to MongoDB
		const client = await connectToDatabase();
		const db = client.db();
		const usersCollection = db.collection("users");

		// Find the specific user by name
		const user = await usersCollection.findOne({ name: name });

		if (!user) {
			return {
				statusCode: 404,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({ error: "User not found" }),
			};
		}

		// Process the user's progress
		const progressRepresentations = user.progress
			.map((chapterIndex, planIndex) => {
				return indexToChapter(planIndex, chapterIndex);
			})
			.filter((chapter) => chapter !== null);

		return {
			statusCode: 200,
			headers: {
				"Content-Type": "application/json",
				"Access-Control-Allow-Origin": "*",
			},
			body: JSON.stringify(progressRepresentations),
		};
	} catch (error) {
		console.error("Error:", error);
		return {
			statusCode: 500,
			headers: {
				"Content-Type": "application/json",
				"Access-Control-Allow-Origin": "*",
			},
			body: JSON.stringify({ error: "Internal server error" }),
		};
	}
};
