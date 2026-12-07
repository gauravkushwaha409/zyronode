import type {
	APIError,
	ApiResponse,
	ServerResponse,
} from "@package/api-client";

export interface PaymentMethodCard {
	payment_method_uuid: string;
	card_brand: string;
	card_last4: string;
	card_exp_month: number;
	card_exp_year: number;
}

export interface ListedPaymentMethod extends PaymentMethodCard {
	priority: number;
	is_main: boolean;
}

export interface ReorderedBackupPaymentMethod {
	payment_method_uuid: string;
	priority: number;
	card_brand: string;
	card_last4: string;
}

export namespace MainPaymentMethodQuery {
	export type ResponsePayload = PaymentMethodCard | null;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ListPaymentMethodsQuery {
	export type ResponsePayload = ListedPaymentMethod[];
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace StartCardSetupMutation {
	export interface ResponsePayload {
		setup_intent_id: string;
		client_secret: string;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace AddPaymentMethodMutation {
	export interface Payload {
		setup_intent_id: string;
	}
	export type ResponsePayload = ListedPaymentMethod & {
		/** True when the same card was already on file (nothing was added). */
		already_saved: boolean;
	};
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, { code?: string }>;
}

export namespace StartPaymentMethodSetupMutation {
	export interface Payload {
		success_url: string;
		cancel_url: string;
	}
	export interface ResponsePayload {
		setup_session_id: string;
		setup_url: string;
	}
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ConfirmPaymentMethodSetupMutation {
	export interface Payload {
		checkout_session_id: string;
	}
	export type ResponsePayload = PaymentMethodCard & { priority: number };
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ConfirmBackupPaymentMethodSetupMutation {
	export interface Payload {
		checkout_session_id: string;
	}
	export type ResponsePayload = PaymentMethodCard & { priority: number };
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace ReorderBackupPaymentMethodsMutation {
	export interface Payload {
		ordered_payment_method_uuids: string[];
	}
	export type ResponsePayload = ReorderedBackupPaymentMethod[];
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}

export namespace MakePaymentMethodMainMutation {
	export interface Payload {
		payment_method_uuid: string;
	}
	export type ResponsePayload = ListedPaymentMethod;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, { code?: string }>;
}

export namespace RemovePaymentMethodMutation {
	export interface Payload {
		payment_method_uuid: string;
	}
	export type ResponsePayload = null;
	export type ServerResponseType = ServerResponse<ResponsePayload>;
	export type AxiosResponseType = ApiResponse<ResponsePayload>;
	export type ErrorResponseType = APIError<string, null>;
}
