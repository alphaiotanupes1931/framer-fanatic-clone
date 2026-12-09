ALTER TABLE public.organization_products ADD COLUMN category text;
UPDATE public.organization_products SET category = 'Apparel' WHERE id = '34d85ce5-08f4-4a37-9a3a-de5dc8ceb6c9';
UPDATE public.organization_products SET category = 'Prints' WHERE id = '3c30842d-cef7-4c2f-9029-af35ea32d4fc';