import { AxiosError, type AxiosResponse } from "axios";

export interface Pagination {
	page: number;
	page_size: number;
	total: number;
	total_pages: number;
	has_next: boolean;
	has_previous: boolean;
}

export interface ServerResponse<T> {
	success: boolean;
	message: string;
	status_code: number;
	data: T;
	pagination?: Pagination;
}
export type ApiResponse<T> = AxiosResponse<ServerResponse<T>>;

export type APIError<
	TErrorCode extends string = string,
	TData = unknown,
> = AxiosError<{
	success: boolean;
	status_code: number;
	error: string;
	error_code: TErrorCode | null;
	errors?: TData;
}>;
