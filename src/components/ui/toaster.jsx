import {
	Toast,
	ToastClose,
	ToastDescription,
	ToastProvider,
	ToastTitle,
	ToastViewport,
	ToastAction,
} from '@/components/ui/toast';
import { useToast } from '@/components/ui/use-toast';
import { SuccessMark } from '@/components/brand/SuccessMark';
import React from 'react';

export function Toaster() {
	const { toasts } = useToast();

	return (
		<ToastProvider>
			{toasts.map(({ id, title, description, action, dismiss, ...props }) => {
				return (
					<Toast key={id} {...props}>
						{/* Marca canónica como icono guía del toast, igual que el
						    prototipo (icons={{ success: <SuccessMark /> }}). Los toasts
						    destructivos conservan su propio lenguaje de error. */}
						<div className="flex items-start gap-2">
							{props.variant !== 'destructive' && (
								<span className="mt-0.5 shrink-0">
									<SuccessMark size={18} />
								</span>
							)}
							<div className="grid gap-1">
								{title && <ToastTitle>{title}</ToastTitle>}
								{description && (
									<ToastDescription>{description}</ToastDescription>
								)}
							</div>
						</div>
						{action && typeof action === 'object' && action.label ? (
							<ToastAction altText={action.label} onClick={action.onClick}>
								{action.label}
							</ToastAction>
						) : (
							action
						)}
						<ToastClose />
					</Toast>
				);
			})}
			<ToastViewport />
		</ToastProvider>
	);
}
