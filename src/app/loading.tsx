/** Мгновенный отклик при переходе между страницами, пока сервер готовит данные */
export default function Loading() {
  return (
    <div className="container-x animate-pulse pt-12" aria-busy="true" aria-label="Загрузка">
      <div className="h-3 w-40 rounded-full bg-ink/[0.07]" />
      <div className="mt-6 h-12 w-3/4 max-w-xl rounded-2xl bg-ink/[0.07]" />
      <div className="mt-3 h-12 w-1/2 max-w-md rounded-2xl bg-ink/[0.07]" />
      <div className="mt-6 h-4 w-full max-w-2xl rounded-full bg-ink/[0.05]" />
      <div className="mt-2 h-4 w-5/6 max-w-xl rounded-full bg-ink/[0.05]" />
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-56 rounded-4xl bg-ink/[0.05]" />)}
      </div>
    </div>
  );
}
