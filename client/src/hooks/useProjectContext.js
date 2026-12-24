import { useOutletContext } from 'react-router-dom';
/** Typed accessor for the context provided by the ProjectDetails shell. */
export function useProjectContext() {
    return useOutletContext();
}
