import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Nochebuena ErrorBoundary:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#ECECE7] p-6 text-center text-[#17211B]">
          <h1 className="font-editorial text-3xl font-medium">Nochebuena</h1>
          <p className="mt-2 max-w-md text-sm text-[#5B645D]">
            Ocurrió un problema inesperado al cargar el árbol. Recarga la página para intentarlo de nuevo.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-full bg-[#1A3124] px-6 py-3 text-sm font-semibold text-[#F6F6F2] cursor-pointer"
          >
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
