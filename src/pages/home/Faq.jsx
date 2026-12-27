import { Icon } from '../../components/Icon'

export function Faq({ items, title = 'Hỏi nhanh, đáp thật' }) {
  return (
    <section aria-labelledby="faq-title" className="bg-white pb-18 pt-14 sm:pb-32 sm:pt-24">
      <div className="shell grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:gap-20">
        <h2 className="display-2" id="faq-title">{title}</h2>
        <div className="border-t-2 border-ice-navy">
          {items.map((item) => (
            <details className="group border-b border-ice-line" key={item.question} name="faq">
              <summary className="flex min-h-17 list-none items-center justify-between gap-5 py-4 text-lg font-bold text-ice-navy hover:text-ice-blue [&::-webkit-details-marker]:hidden">
                {item.question}
                <span className="bubble group-open:border-ice-gold group-open:bg-ice-gold">
                  <Icon className="group-open:hidden" name="plus" size="1rem" strokeWidth={3} />
                  <Icon className="hidden group-open:block" name="minus" size="1rem" strokeWidth={3} />
                </span>
              </summary>
              <p className="max-w-2xl pb-6 pr-10 leading-relaxed">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
