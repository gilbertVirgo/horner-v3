const { MongoClient } = require("mongodb");

// Import the plan data
const plan = require("./data/plan.js");

// Function to calculate total chapters for each section
function calculateSectionLimits() {
	return plan.map((section) => {
		return section.reduce(
			(total, [bookName, chapterCount]) => total + chapterCount,
			0
		);
	});
}

// Cache the section limits
const sectionLimits = calculateSectionLimits();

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
		// Only allow POST requests
		if (event.httpMethod !== "POST") {
			return {
				statusCode: 405,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({
					error: "Method not allowed. Use POST.",
				}),
			};
		}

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

		// Get the progress array from POST body
		if (!event.body) {
			return {
				statusCode: 400,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({
					error: "Request body is required",
				}),
			};
		}

		// Parse the JSON array from the request body
		let progressUpdates;
		try {
			progressUpdates = JSON.parse(event.body);

			// Validate that it's an array
			if (!Array.isArray(progressUpdates)) {
				throw new Error("Progress must be an array");
			}

			// Validate that all elements are numbers
			if (!progressUpdates.every((item) => typeof item === "number")) {
				throw new Error("All progress values must be numbers");
			}
		} catch (parseError) {
			return {
				statusCode: 400,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({
					error: "Invalid request body: must be a JSON array of numbers",
				}),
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

		// Update the user's progress by adding the progress updates
		const currentProgress = user.progress || [];
		const updatedProgress = currentProgress.map((currentValue, index) => {
			if (index < progressUpdates.length) {
				const newValue = currentValue + progressUpdates[index];
				// Use modulo to wrap around if the value exceeds the section limit
				if (index < sectionLimits.length) {
					return newValue % sectionLimits[index];
				}
				return newValue;
			}
			return currentValue;
		});

		// If progressUpdates has more elements than currentProgress, extend the array
		if (progressUpdates.length > currentProgress.length) {
			for (
				let i = currentProgress.length;
				i < progressUpdates.length;
				i++
			) {
				const newValue = progressUpdates[i];
				// Use modulo to wrap around if the value exceeds the section limit
				if (i < sectionLimits.length) {
					updatedProgress.push(newValue % sectionLimits[i]);
				} else {
					updatedProgress.push(newValue);
				}
			}
		}

		// Update the user's progress in the database
		const updateResult = await usersCollection.updateOne(
			{ name: name },
			{ $set: { progress: updatedProgress } }
		);

		if (updateResult.modifiedCount === 0) {
			return {
				statusCode: 500,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
				body: JSON.stringify({ error: "Failed to update progress" }),
			};
		}

		return {
			statusCode: 200,
			headers: {
				"Content-Type": "application/json",
				"Access-Control-Allow-Origin": "*",
			},
			body: JSON.stringify({
				success: true,
				message: "Progress updated successfully",
				updatedProgress: updatedProgress,
			}),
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
