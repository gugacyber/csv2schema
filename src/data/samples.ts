import type { Delimiter, LocaleId } from '../core/types';

export interface SampleDataset {
  id: string;
  name: string;
  description: string;
  filename: string;
  delimiterHint: Delimiter;
  localeHint: LocaleId;
  content: string;
}

const SAAS_CUSTOMERS = `customer_id,full_name,email,is_active,plan,signup_date,last_login_at,monthly_spend,seats,notes
a1b2c3d4-1111-4aaa-8bbb-000000000001,Avery Stone,avery.stone@example.com,true,Pro,2025-01-15,2025-06-01T14:30:00Z,"$1,299.00",12,Expanded workspace seats
a1b2c3d4-1111-4aaa-8bbb-000000000002,Blake Rivera,blake.rivera@example.com,true,Enterprise,2025-02-03,2025-06-03T09:12:45Z,"$4,850.50",80,N/A
a1b2c3d4-1111-4aaa-8bbb-000000000003,Casey Morgan,casey.morgan@example.com,false,Free,2025-02-20,,"$0.00",1,Trial account created
a1b2c3d4-1111-4aaa-8bbb-000000000004,Dakota Lee,dakota.lee@example.com,true,Pro,2025-03-11,2025-06-08T18:05:10Z,"$349.25",8,Annual billing review
a1b2c3d4-1111-4aaa-8bbb-000000000005,Emerson Patel,emerson.patel@example.com,false,Free,2025-03-29,2025-04-01T08:00:00Z,"$0.00",1,-
a1b2c3d4-1111-4aaa-8bbb-000000000006,Finley Brooks,finley.brooks@example.com,true,Enterprise,2025-04-14,2025-06-09T21:45:00Z,"$6,200.00",150,Priority support enabled
a1b2c3d4-1111-4aaa-8bbb-000000000007,Harper Kim,harper.kim@example.com,true,Pro,2025-04-30,2025-06-10T11:20:30Z,"$799.99",20,Invoice sent
a1b2c3d4-1111-4aaa-8bbb-000000000008,Indigo Shah,indigo.shah@example.com,false,Pro,2025-05-09,2025-05-10T16:00:00Z,"$99.00",5,
a1b2c3d4-1111-4aaa-8bbb-000000000009,Jordan Vega,jordan.vega@example.com,true,Enterprise,2025-05-22,2025-06-11T07:55:12Z,"$5,125.75",95,Renewal scheduled
a1b2c3d4-1111-4aaa-8bbb-000000000010,Kai Nguyen,kai.nguyen@example.com,false,Free,2025-06-01,2025-06-01T12:00:00Z,"$0.00",1,-`;

const RETAIL_ORDERS = `order_id;customer_name;order_date;total_amount;shipping_fee;is_paid;status;coupon_code
5001;Ana Souza;15/03/2025;R$ 1.234,56;24,90;sim;Delivered;WELCOME10
5002;Bruno Lima;25/03/2025;R$ 89,90;12,50;não;Shipped;N/A
5003;Carla Mendes;02/04/2025;R$ 450,00;0,00;sim;Processing;-
5004;Diego Costa;14/04/2025;R$ 2.750,75;35,00;sim;Delivered;FREESHIP
5005;Elisa Rocha;29/04/2025;R$ 129,99;18,90;não;Cancelled;N/A
5006;Fabio Alves;05/05/2025;R$ 560,40;22,00;sim;Shipped;-
5007;Gabi Nunes;18/05/2025;R$ 75,00;9,90;não;Processing;WELCOME10
5008;Hugo Dias;27/05/2025;R$ 3.100,20;45,50;sim;Delivered;-
5009;Iris Campos;08/06/2025;R$ 210,10;15,00;sim;Shipped;FREESHIP`;

const MESSY_LEGACY = `order,user,group,postal_code,customer_name,order_date,amount,notes,order
1001,ana,admin,01234,O'Brien,2025-03-15,12.50,First note,A
1002,beto,staff,0042,"'; DROP TABLE orders;--",2024-02-29,8.75,"Line one
Line two",B
1003,carol,staff,04567-000,Silva,2026-02-31,20.00,N/A,C
1004,diego,staff,00123,Costas,2025-04-02,5.00,,D
1005,elena,manager,09876,"O'Connor",2025-05-12,100.25,Follow up,E
1006,fabio,staff,05432,Martins,2025-06-20,0.00,Duplicate header test,F`;

export const SAMPLE_DATASETS: readonly SampleDataset[] = [
  {
    id: 'saas-customers',
    name: 'SaaS Customers (en-US)',
    description:
      'Mixed UUIDs, emails, booleans, ISO timestamps, USD amounts, enums, and nulls.',
    filename: 'saas-customers.csv',
    delimiterHint: ',',
    localeHint: 'en-US',
    content: SAAS_CUSTOMERS,
  },
  {
    id: 'retail-orders',
    name: 'Retail Orders (EU / Brazil Format)',
    description:
      'Semicolon delimiter, day-first dates, R$ currency, decimal commas, and sim/não booleans.',
    filename: 'retail-orders.csv',
    delimiterHint: ';',
    localeHint: 'pt-BR',
    content: RETAIL_ORDERS,
  },
  {
    id: 'messy-legacy',
    name: 'Messy Legacy Export',
    description:
      'Duplicate headers, reserved SQL names, leading-zero postal codes, an invalid date outlier, apostrophes, and an injection payload.',
    filename: 'messy-legacy.csv',
    delimiterHint: ',',
    localeHint: 'auto',
    content: MESSY_LEGACY,
  },
];

export function getSampleDataset(id: string): SampleDataset | undefined {
  return SAMPLE_DATASETS.find((sample) => sample.id === id);
}
