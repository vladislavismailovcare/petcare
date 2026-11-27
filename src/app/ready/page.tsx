import type { Metadata } from "next";
import { PageHero } from "@/components/FilterBar";
import { Simulator } from "@/components/Simulator";

export const metadata: Metadata = { title: "Симулятор владельца" };

export default function ReadyPage() {
  return (
    <>
      <PageHero
        eyebrow="Pet Owner Simulator · проверка готовности"
        title={<>Готовы ли вы <span className="italic font-medium text-clay">к питомцу?</span></>}
        text="Восемь вопросов о вашей жизни, честный ответ о деньгах, времени и рисках. Самые частые причины возврата животных в приют — неожиданные расходы, нехватка времени и запрет хозяина квартиры. Посчитайте это заранее."
      />
      <section className="container-x"><Simulator /></section>
    </>
  );
}
