/** Opens an employee record while keeping list query params such as page and search. */
export function employeeRecordHref(pathname: string, search: string, id: string): string {
  const params = new URLSearchParams(search)
  params.delete('action')
  params.delete('tab')
  params.set('id', id)
  return `${pathname}?${params.toString()}`
}
