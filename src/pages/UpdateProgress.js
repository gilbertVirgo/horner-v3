import React, { useEffect, useState } from "react";

function UpdateProgress({ username, onLogout }) {
	const [progress, setProgress] = useState([]);
	const [loading, setLoading] = useState(true);
	const [updating, setUpdating] = useState(false);
	const [error, setError] = useState("");
	const [selectedChapters, setSelectedChapters] = useState([]);

	// Load user's current progress
	useEffect(() => {
		const loadProgress = async () => {
			try {
				const response = await fetch(
					`/.netlify/functions/getProgress?name=${encodeURIComponent(
						username
					)}`
				);
				if (response.ok) {
					const progressData = await response.json();
					setProgress(progressData);
					// Initialize selectedChapters array with false for each chapter
					setSelectedChapters(
						new Array(progressData.length).fill(false)
					);
				} else {
					setError("Failed to load progress");
				}
			} catch (error) {
				console.error("Error loading progress:", error);
				setError("Unable to load progress");
			} finally {
				setLoading(false);
			}
		};

		loadProgress();
	}, [username]);

	const handleLogout = () => {
		localStorage.removeItem("username");
		onLogout();
	};

	const handleCheckboxChange = (index) => {
		const newSelectedChapters = [...selectedChapters];
		newSelectedChapters[index] = !newSelectedChapters[index];
		setSelectedChapters(newSelectedChapters);
	};

	const handleUpdateProgress = async (e) => {
		e.preventDefault();
		setUpdating(true);
		setError("");

		try {
			// Create progress updates array based on selected checkboxes
			const progressUpdates = selectedChapters.map((isSelected) =>
				isSelected ? 1 : 0
			);

			// Build ESV.org URL for selected chapters
			const selectedChapterNames = progress.filter(
				(chapter, index) => selectedChapters[index]
			);
			if (selectedChapterNames.length > 0) {
				const esvUrl = `https://esv.org/${selectedChapterNames.join(
					";"
				)}`;
				window.open(esvUrl, "_blank");
			}

			const response = await fetch(
				`/.netlify/functions/updateProgress?name=${encodeURIComponent(
					username
				)}`,
				{
					method: "POST",
					headers: {
						"Content-Type": "application/json",
					},
					body: JSON.stringify(progressUpdates),
				}
			);

			if (response.ok) {
				const result = await response.json();
				// Reload progress to show updated values
				const updatedResponse = await fetch(
					`/.netlify/functions/getProgress?name=${encodeURIComponent(
						username
					)}`
				);
				if (updatedResponse.ok) {
					const updatedProgress = await updatedResponse.json();
					setProgress(updatedProgress);
					// Reset checkboxes after successful update
					setSelectedChapters(
						new Array(updatedProgress.length).fill(false)
					);
				}
			} else {
				setError("Failed to update progress");
			}
		} catch (error) {
			console.error("Error updating progress:", error);
			setError("Unable to update progress");
		} finally {
			setUpdating(false);
		}
	};

	if (loading) {
		return (
			<main>
				<p>Loading...</p>
			</main>
		);
	}

	return (
		<main>
			<header>
				<h1>Welcome, {username}!</h1>
				<button onClick={handleLogout}>Logout</button>
			</header>

			<section>
				<h2>Your Progress</h2>
				{progress.length > 0 ? (
					<form onSubmit={handleUpdateProgress}>
						{progress.map((chapter, index) => (
							<div key={index}>
								<input
									type="checkbox"
									id={`chapter-${index}`}
									checked={selectedChapters[index] || false}
									onChange={() => handleCheckboxChange(index)}
									disabled={updating}
								/>
								<label htmlFor={`chapter-${index}`}>
									{chapter}
								</label>
							</div>
						))}
						<button type="submit" disabled={updating}>
							{updating
								? "Updating..."
								: "Update Selected Chapters"}
						</button>
					</form>
				) : (
					<p>No progress recorded yet.</p>
				)}
				{error && <p>{error}</p>}
			</section>
		</main>
	);
}

export default UpdateProgress;
