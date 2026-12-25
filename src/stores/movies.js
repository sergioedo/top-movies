import { onMount } from 'nanostores'
import { persistentAtom, persistentMap } from '@nanostores/persistent'
import { $user, anonymousUser, isAnonymousUser } from './user'
import { computed, task } from 'nanostores'
import { GENRES } from '@libs/genres'

const storageEncoding = {
	encode: JSON.stringify,
	decode: (value) => (value && JSON.parse(value)) || [],
}

// User Movies
export const $movies = persistentMap('nano-movies:', {
	[anonymousUser.email]: []
}, storageEncoding)

export const getUserMovies = () => $movies.get()[$user.get()?.email || anonymousUser.email] || []

const fetchUserMovies = async (userEmail) => {
	const firstPathSegment = window.location.pathname.split('/')[1];
	const genre = GENRES.includes(firstPathSegment) ? firstPathSegment : undefined;
	const response = await fetch(`/api/user/movies${genre ? '?genre=' + genre : ''}`, {
		method: "GET",
		credentials: "include",
	});

	if (response.ok) {
		const userMovies = await response.json();
		$movies.setKey(userEmail, userMovies)
	}
}

export const updateMovieStatus = async (movieId, newStatus, year) => {
	let movies = getUserMovies()
	// Find movie to add or update
	if (movies.find((m) => m.id === movieId)) {
		movies = movies.map((movie) =>
			movie.id === movieId ? { ...movie, status: newStatus } : movie
		);
	} else {
		movies = [
			...movies,
			{ id: movieId, status: newStatus, year },
		];
	}
	// Save on localstorage
	$movies.setKey($user.get()?.email || anonymousUser.email, movies)

	// Save user movie (server)
	if ($user.get() && !isAnonymousUser($user.get())) {
		const response = await fetch("/api/user/movies/" + movieId, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			credentials: "include",
			body: JSON.stringify({
				movieId,
				status: newStatus,
			}),
		});
		// force refresh movies after update, for dynamic user content (ex. next movies)
		await fetchUserMovies($user.get().email)
	}
}

$user.listen(async (currentUser, previousUser) => {
	if (!isAnonymousUser(previousUser)) {
		$movies.setKey(previousUser?.email, []) //clear movies from previous user
	}
	if (currentUser && !isAnonymousUser(currentUser)) {
		await fetchUserMovies(currentUser?.email)
	}
})

// Next movies
export const $nextUserMovies = computed([$user, $movies], user => task(async () => {
	try {
		if (user && !isAnonymousUser(user)) {
			const firstPathSegment = window.location.pathname.split('/')[1];
			const genre = GENRES.includes(firstPathSegment) ? firstPathSegment : undefined;

			const response = await fetch(`/api/user/movies/next${genre ? '?genre=' + genre : ''}`, {
				method: "GET",
				headers: {
					"Content-Type": "application/json",
				},
				credentials: "include", // Asegúrate de incluir cookies
			});

			if (response.ok) {
				const nextUserMovies = await response.json();
				return nextUserMovies;
			}
		}
	} catch {
		// ERROR: cannot get nextUserMovies
	}
}))

// User Movie Statistics
const getMoviesStats = (movies, totalMoviesCount) => {
	const seenMoviesCount = movies.filter(
		(m) => m.status === "WATCHED"
	).length;
	const discardMoviesCount = movies.filter(
		(m) => m.status === "DISCARD"
	).length;
	const seenPercentage = Math.round(
		(seenMoviesCount / totalMoviesCount) * 100
	);
	const discardPercentage = Math.round(
		(discardMoviesCount / totalMoviesCount) * 100
	);
	return {
		seenMoviesCount,
		discardMoviesCount,
		unseenMoviesCount:
			totalMoviesCount - seenMoviesCount - discardMoviesCount,
		seenPercentage,
		discardPercentage,
		unseenPercentage: 100 - seenPercentage - discardPercentage,
	};
}

export const getUserMoviesStats = (movies) => {
	return getMoviesStats(applyUserMoviesStatus(movies), movies.length)
}

export const applyUserMoviesStatus = (movies) => {
	const userMovies = getUserMovies();
	const moviesWithUserStats = movies.map((m) => {
		const userMovie = userMovies.find(um => um.id === m.id);
		if (userMovie) {
			return { ...m, status: userMovie.status }
		}
		return m
	});
	return moviesWithUserStats;
}

export const getAllUserMoviesStats = (totalMoviesCount) => {
	return getMoviesStats(getUserMovies(), totalMoviesCount);
}

// Movie Filters:
export const defaultMovieFilters = {
	showPendingMovies: true,
	providerIds: [],
}

const filtersEncoding = {
	encode: JSON.stringify,
	decode: (value) => (value ? { ...defaultMovieFilters, ...JSON.parse(value) } : defaultMovieFilters),
}

export const $movieFilters = persistentAtom('nano-movie-filters', defaultMovieFilters, filtersEncoding)

export const matchesMovieFilters = (movie, movieFilters) => {
	const showPending = movieFilters?.showPendingMovies ?? true
	const selectedProviders = movieFilters?.providerIds || []
	const matchesStatus = !showPending || ["UNKNOWN"].includes(movie.status || "UNKNOWN")
	const matchesProvider = selectedProviders.length === 0
		|| (Array.isArray(movie.provider_ids) && movie.provider_ids.some((id) => selectedProviders.includes(id)))
	return matchesStatus && matchesProvider
}

onMount($movies, () => {
	// Mount mode
	(async () => {
		if ($user.get() && !isAnonymousUser($user.get())) {
			// force refresh movies on mount, to mantain synced
			await fetchUserMovies($user.get().email)
		}
	})();
	return () => {
		// Disabled mode
	}
})