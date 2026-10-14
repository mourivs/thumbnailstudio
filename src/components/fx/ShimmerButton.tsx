import type {ButtonHTMLAttributes} from 'react';
import {cn} from '../../lib/cn';

// Adaptado de "Shimmer Button" (21st.dev, dillionverma): uma luz percorre o contorno do botão.
// O brilho é CSS puro, lento, e fica estático com movimento reduzido.
export function ShimmerButton({className,children,...props}:ButtonHTMLAttributes<HTMLButtonElement>){
 return <button {...props} className={cn('primary-button shimmer-button',className)}><span className="shimmer-ring" aria-hidden="true"/><span className="shimmer-label">{children}</span></button>;
}
