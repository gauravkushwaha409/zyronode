export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 20;

export function pagination(page?: number, limit?: number) {
	const currentPage = Math.max(page ?? DEFAULT_PAGE, 1);
	const pageSize = Math.min(Math.max(limit ?? DEFAULT_LIMIT, 1), 100);
	return {
		page: currentPage,
		limit: pageSize,
		skip: (currentPage - 1) * pageSize,
	};
}
