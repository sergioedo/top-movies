import { getMovieProviderById, MOVIE_PROVIDERS } from "@libs/providers";
import { useMovieFilters } from "hooks/useMovieFilters";
import { useState, useRef, useEffect } from "react";

const ProviderSelector = ({ selectedProviders = [], onChange }) => {
	const [isOpen, setIsOpen] = useState(false);
	const containerRef = useRef(null);

	useEffect(() => {
		if (!isOpen) return;

		const handleClickOutside = (event) => {
			if (containerRef.current && !containerRef.current.contains(event.target)) {
				setIsOpen(false);
			}
		};
		const handleKeyDown = (event) => {
			if (event.key === "Escape") {
				setIsOpen(false);
			}
		};

		document.addEventListener("mousedown", handleClickOutside);
		document.addEventListener("keydown", handleKeyDown);
		return () => {
			document.removeEventListener("mousedown", handleClickOutside);
			document.removeEventListener("keydown", handleKeyDown);
		};
	}, [isOpen]);

	const toggleOption = (providerId) => {
		const nextProviders = selectedProviders.includes(providerId)
			? selectedProviders.filter((id) => id !== providerId)
			: [...selectedProviders, providerId];
		onChange(nextProviders);
	};

	const renderLabel = () => {
		if (selectedProviders.length === 0) {
			return "Por plataforma...";
		}

		return (
			<div className="flex flex-wrap gap-1 items-center">
				{selectedProviders.map((id) => {
					const provider = getMovieProviderById(id);
					if (!provider) return null;
					return (
						<img
							key={id}
							className="rounded-md w-5 h-5 object-cover"
							src={`https://media.themoviedb.org/t/p/original${provider.logo_path}`}
							alt={provider.provider_name}
							title={provider.provider_name}
						/>
					);
				})}
			</div>
		);
	};

	return (
		<div ref={containerRef} className="w-full max-w-xs flex gap-2 items-center">
			<label
				htmlFor="provider-filter"
				className="hidden md:block w-fit pl-0.5 text-md text-slate-300"
			>
				Plataformas:
			</label>
			<div className="relative min-w-44">
				{/* Trigger button */}
				<button
					id="provider-filter"
					type="button"
					role="combobox"
					className="inline-flex w-full items-center justify-between gap-2 border rounded-xl px-3 py-2 text-sm font-medium tracking-wide bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500"
					aria-haspopup="listbox"
					aria-expanded={isOpen}
					onClick={() => setIsOpen((prev) => !prev)}
				>
					<span className="text-sm w-full font-normal text-start overflow-hidden text-ellipsis whitespace-nowrap">
						{renderLabel()}
					</span>
					<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-5 shrink-0">
						<path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
					</svg>
				</button>

				{/* Options List */}
				{isOpen && (
					<div className="absolute z-20 right-0 top-11 w-64 overflow-hidden border rounded-xl bg-slate-800 border-slate-700 shadow-lg">
						{selectedProviders.length > 0 && (
							<button
								type="button"
								className="w-full px-4 py-2 text-left text-xs font-medium text-red-400 hover:bg-white/5 border-b border-slate-700"
								onClick={() => onChange([])}
							>
								Limpiar selección ({selectedProviders.length})
							</button>
						)}
						<ul className="flex max-h-60 w-full flex-col overflow-y-auto py-1.5" role="listbox" aria-multiselectable="true">
							{MOVIE_PROVIDERS.map(({ logo_path, provider_id, provider_name }) => (
								<li key={provider_id} role="option" aria-selected={selectedProviders.includes(provider_id)}>
									<label className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/5 cursor-pointer">
										<input
											type="checkbox"
											className="size-4 border border-slate-600 bg-slate-800 rounded-sm focus:ring-2 focus:ring-red-600"
											checked={selectedProviders.includes(provider_id)}
											onChange={() => toggleOption(provider_id)}
										/>
										<img
											className="rounded-md w-5 h-5 object-cover shrink-0"
											src={`https://media.themoviedb.org/t/p/original${logo_path}`}
											alt=""
										/>
										<span className="truncate">{provider_name}</span>
									</label>
								</li>
							))}
						</ul>
					</div>
				)}
			</div>
		</div>
	);
};

const MovieFilters = () => {
	const [movieFilters, setMovieFilters] = useMovieFilters();
	const { showPendingMovies, providerIds = [] } = movieFilters;

	const handleFilterPendings = () => {
		setMovieFilters({
			...movieFilters,
			showPendingMovies: !showPendingMovies,
		});
	};

	const handleProvidersChange = (nextProviderIds) => {
		setMovieFilters({
			...movieFilters,
			providerIds: nextProviderIds,
		});
	};

	return (
		<div className="flex flex-row gap-4 items-center justify-evenly">
			<ProviderSelector
				selectedProviders={providerIds}
				onChange={handleProvidersChange}
			/>

			<label className="flex items-center">
				<span className="mr-2 text-white text-md">
					{showPendingMovies ? 'Pendientes' : 'Todas'}
				</span>
				<div className={`w-10 h-6 rounded-full shadow-inner flex items-center transition-all cursor-pointer ${showPendingMovies ? 'bg-red-600' : 'bg-gray-300'}`} onClick={handleFilterPendings}>
					<div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-all ${showPendingMovies ? 'translate-x-5' : 'translate-x-1'}`}>
					</div>
				</div>
			</label>
		</div>
	);
};

export default MovieFilters;
