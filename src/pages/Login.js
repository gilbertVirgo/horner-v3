import React, { useState } from "react";

function Login({ onLogin }) {
	const [username, setUsername] = useState("");
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(false);

	const handleSubmit = async (e) => {
		e.preventDefault();
		if (!username.trim()) {
			setError("Please enter a username");
			return;
		}

		setLoading(true);
		setError("");

		try {
			// Check if user exists by trying to get their progress
			const response = await fetch(
				`/.netlify/functions/getProgress?name=${encodeURIComponent(
					username.trim()
				)}`
			);

			if (response.ok) {
				// User exists, store in localStorage and login
				localStorage.setItem("username", username.trim());
				onLogin(username.trim());
			} else if (response.status === 404) {
				setError("User not found. Please check your username.");
			} else {
				setError("An error occurred. Please try again.");
			}
		} catch (error) {
			console.error("Login error:", error);
			setError("Unable to connect. Please try again.");
		} finally {
			setLoading(false);
		}
	};

	return (
		<main>
			<h1>Login</h1>
			<form onSubmit={handleSubmit}>
				<div>
					<label htmlFor="username">Username:</label>
					<input
						type="text"
						id="username"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						disabled={loading}
					/>
				</div>
				<button type="submit" disabled={loading}>
					{loading ? "Logging in..." : "Login"}
				</button>
				{error && <p>{error}</p>}
			</form>
		</main>
	);
}

export default Login;
