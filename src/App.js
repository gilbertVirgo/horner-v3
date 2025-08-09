import {
	Navigate,
	Route,
	BrowserRouter as Router,
	Routes,
} from "react-router-dom";
import React, { useEffect, useState } from "react";

// Import page components
import Login from "./pages/Login";
import UpdateProgress from "./pages/UpdateProgress";

function App() {
	const [user, setUser] = useState(null);
	const [loading, setLoading] = useState(true);

	// Check for existing login on app start
	useEffect(() => {
		const storedUsername = localStorage.getItem("username");
		if (storedUsername) {
			setUser(storedUsername);
		}
		setLoading(false);
	}, []);

	const handleLogin = (username) => {
		setUser(username);
	};

	const handleLogout = () => {
		setUser(null);
	};

	if (loading) {
		return (
			<main>
				<p>Loading...</p>
			</main>
		);
	}

	return (
		<Router>
			<Routes>
				<Route
					path="/login"
					element={
						user ? (
							<Navigate to="/dashboard" replace />
						) : (
							<Login onLogin={handleLogin} />
						)
					}
				/>
				<Route
					path="/dashboard"
					element={
						user ? (
							<UpdateProgress
								username={user}
								onLogout={handleLogout}
							/>
						) : (
							<Navigate to="/login" replace />
						)
					}
				/>
				<Route
					path="/"
					element={
						<Navigate to={user ? "/dashboard" : "/login"} replace />
					}
				/>
			</Routes>
		</Router>
	);
}

export default App;
