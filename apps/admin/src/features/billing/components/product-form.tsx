import {
	FormInput,
	FormTextarea,
} from "@package/form";

interface ProductFormProps {
	isPending?: boolean;
}

export function ProductForm(_props: ProductFormProps) {
	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-col gap-1.5">
				<FormInput
					name="name"
					label="Product name"
					placeholder="e.g. Starter"
				/>
			</div>
			<div className="flex flex-col gap-1.5">
				<FormTextarea
					name="description"
					label="Description"
					placeholder="Describe this product"
				/>
			</div>
		</div>
	);
}
