import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';

const ERP_FUNCTION_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'prepare_sales_order',
    description:
      'افتح صفحة الطلبات واملأ نموذج إنشاء أوردر / فاتورة مبيعات جديدة مسبقاً بالبيانات المستخرجة دون حفظها تلقائياً ليراجعها المستخدم ويؤكدها.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        customerId: {
          type: Type.STRING,
          description: 'معرف العميل إذا تطابق مع أحد العملاء الموجودين في context.customers',
        },
        customerName: { type: Type.STRING, description: 'اسم العميل' },
        customerPhone: { type: Type.STRING, description: 'رقم هاتف العميل (مثال: 010xxxxxxxx)' },
        governorate: { type: Type.STRING, description: 'المحافظة (مثال: القاهرة، الجيزة، الإسكندرية)' },
        address: { type: Type.STRING, description: 'العنوان بالتفصيل' },
        saveAsNewCustomer: { type: Type.BOOLEAN, description: 'هل يُحفظ كعميل جديد في الدليل (افتراضي true للعميل اليدوي)' },
        items: {
          type: Type.ARRAY,
          description: 'قائمة الأصناف المطلوبة في الطلب',
          items: {
            type: Type.OBJECT,
            properties: {
              productId: {
                type: Type.STRING,
                description: 'معرف الصنف إذا تطابق مع context.products',
              },
              productName: { type: Type.STRING, description: 'اسم الصنف المطلوب كما ذكره المستخدم' },
              qty: { type: Type.NUMBER, description: 'الكمية المطلوبة' },
              unitPrice: { type: Type.NUMBER, description: 'سعر الوحدة للقطعة بالجنيه إذا حدده المستخدم' },
            },
            required: ['qty'],
          },
        },
        discount: { type: Type.NUMBER, description: 'قيمة الخصم بالجنيه' },
        paymentMethod: {
          type: Type.STRING,
          description: 'طريقة الدفع: كاش | إنستاباي | فودافون كاش | تحويل بنكي | آجل',
        },
        shippingCompany: {
          type: Type.STRING,
          description: 'شركة أو وسيلة الشحن: بدون شحن | أرجنت | عربية ربع نقل | عربية نص نقل | عربية جامبو | أخرى',
        },
        trackingNumber: { type: Type.STRING, description: 'رقم الشحنة أو البوليصة إن وجد' },
        shippingCost: { type: Type.NUMBER, description: 'تكلفة الشحن بالجنيه' },
        shippingPayer: {
          type: Type.STRING,
          description: 'من يتحمل الشحن: customer (على العميل) أو merchant (على التاجر / شحن مجاني)',
        },
        extraExpenses: { type: Type.NUMBER, description: 'مصاريف تغليف أو تحميل إضافية بالجنيه' },
        extraExpensesPayer: { type: Type.STRING, description: 'customer أو merchant' },
        depositAmount: { type: Type.NUMBER, description: 'المقدم أو العربون المدفوع بالجنيه' },
        status: {
          type: Type.STRING,
          description: 'حالة الطلب: مكتمل | قيد التجهيز | قيد الانتظار | قيد الشحن | مستلم | مرتجع شحن | آجل',
        },
        notes: { type: Type.STRING, description: 'أي ملاحظات إضافية على الطلب' },
      },
    },
  },
  {
    name: 'prepare_expense',
    description: 'افتح صفحة المصروفات واملأ نموذج تسجيل مصروف جديد ليراجعه المستخدم ويؤكده.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'عنوان أو وصف المصروف' },
        category: {
          type: Type.STRING,
          description: 'تصنيف المصروف: rent | salaries | facilities | shipping | marketing | petty_cash',
        },
        amount: { type: Type.NUMBER, description: 'قيمة المصروف بالجنيه' },
        date: { type: Type.STRING, description: 'تاريخ الدفع بصيغة YYYY-MM-DD' },
        paymentSourceId: {
          type: Type.STRING,
          description: 'مصدر الدفع: acc-cash (كاش) | acc-instapay (إنستاباي) | acc-wallet (فودافون كاش) | acc-bank (تحويل بنكي)',
        },
        beneficiary: { type: Type.STRING, description: 'الجهة أو الشخص المستفيد' },
        beneficiaryPhone: { type: Type.STRING, description: 'رقم هاتف المستفيد' },
        isRecurring: { type: Type.BOOLEAN, description: 'هل المصروف شهري متكرر؟' },
        recurringDay: { type: Type.STRING, description: 'يوم الدفع الشهري: 1 | 5 | 10 | 15 | 20 | 25 | last' },
        notes: { type: Type.STRING, description: 'ملاحظات إضافية' },
      },
    },
  },
  {
    name: 'prepare_payment',
    description: 'افتح صفحة الخزينة واملأ نموذج استلام فلوس من عميل (receipt) أو دفع فلوس لمورد (disbursement).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        mode: { type: Type.STRING, description: 'receipt (تحصيل من عميل) أو disbursement (دفع لمورد)' },
        partyId: { type: Type.STRING, description: 'معرف العميل أو المورد إذا تطابق مع السياق' },
        partyName: { type: Type.STRING, description: 'اسم العميل أو المورد' },
        amount: { type: Type.NUMBER, description: 'المبلغ المدفوع بالجنيه' },
        accountId: {
          type: Type.STRING,
          description: 'قناة الدفع: acc-cash | acc-instapay | acc-wallet | acc-bank',
        },
        date: { type: Type.STRING, description: 'تاريخ العملية بصيغة YYYY-MM-DD' },
        reference: { type: Type.STRING, description: 'رقم المرجع أو الإيصال' },
        notes: { type: Type.STRING, description: 'ملاحظات' },
      },
    },
  },
  {
    name: 'prepare_customer',
    description: 'افتح صفحة العملاء واملأ نموذج إضافة عميل جديد.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'اسم العميل' },
        company: { type: Type.STRING, description: 'اسم الشركة أو النشاط' },
        phone: { type: Type.STRING, description: 'رقم الموبايل' },
        email: { type: Type.STRING, description: 'البريد الإلكتروني' },
        type: { type: Type.STRING, description: 'نوع العميل: VIP | نقدي | آجل' },
        balance: { type: Type.NUMBER, description: 'الرصيد الافتتاحي عليه بالجنيه' },
        governorate: { type: Type.STRING, description: 'المحافظة' },
        address: { type: Type.STRING, description: 'العنوان بالتفصيل' },
      },
    },
  },
  {
    name: 'prepare_supplier',
    description: 'افتح صفحة الموردين واملأ نموذج إضافة مورد أو مصنع أو ورشة جديدة.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'اسم المورد / المصنع / الورشة' },
        contactPerson: { type: Type.STRING, description: 'اسم المسؤول أو المندوب' },
        phone: { type: Type.STRING, description: 'رقم الهاتف / واتساب' },
        secondaryPhone: { type: Type.STRING, description: 'رقم هاتف إضافي' },
        governorate: { type: Type.STRING, description: 'المحافظة' },
        address: { type: Type.STRING, description: 'العنوان بالتفصيل' },
        balance: { type: Type.NUMBER, description: 'رصيد دائن افتتاحي للمورد بالجنيه' },
        notes: { type: Type.STRING, description: 'ملاحظات ونوع البضاعة' },
      },
    },
  },
  {
    name: 'prepare_supply_order',
    description: 'افتح صفحة الموردين واملأ نموذج تسجيل فاتورة شراء / توريد بضاعة من مورد.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierId: { type: Type.STRING, description: 'معرف المورد إذا تطابق مع context.suppliers' },
        supplierName: { type: Type.STRING, description: 'اسم المورد' },
        amount: { type: Type.NUMBER, description: 'إجمالي فاتورة الشراء بالجنيه' },
        paidNow: { type: Type.NUMBER, description: 'المبلغ المدفوع الآن للمورد بالجنيه' },
        accountId: { type: Type.STRING, description: 'acc-cash | acc-instapay | acc-wallet | acc-bank' },
        notes: { type: Type.STRING, description: 'تفاصيل البضاعة' },
      },
    },
  },
  {
    name: 'prepare_supplier_return',
    description: 'افتح صفحة الموردين واملأ نموذج تسجيل مرتجع بضاعة لمورد.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        supplierId: { type: Type.STRING, description: 'معرف المورد' },
        supplierName: { type: Type.STRING, description: 'اسم المورد' },
        productId: { type: Type.STRING, description: 'معرف الصنف المرتجع' },
        productName: { type: Type.STRING, description: 'اسم الصنف المرتجع' },
        qty: { type: Type.NUMBER, description: 'الكمية المرتجعة' },
        unitPrice: { type: Type.NUMBER, description: 'سعر المرتجع للوحدة' },
        refundType: {
          type: Type.STRING,
          description: 'credit_deduction (خصم من حساب المورد) أو cash (استلام الفلوس في الخزينة)',
        },
        accountId: { type: Type.STRING, description: 'acc-cash | acc-instapay | acc-wallet | acc-bank' },
        notes: { type: Type.STRING, description: 'سبب المرتجع' },
      },
    },
  },
  {
    name: 'prepare_product',
    description: 'افتح صفحة المخزون واملأ نموذج إضافة منتج / صنف جديد.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'اسم المنتج' },
        category: {
          type: Type.STRING,
          description: 'القسم: مشروبات ومأكولات | إلكترونيات | إكسسوارات | عطور | ملابس | مستلزمات',
        },
        unit: { type: Type.STRING, description: 'الوحدة: قطعة | علبة | كيلوجرام | زجاجة' },
        costPrice: { type: Type.NUMBER, description: 'سعر الشراء / التكلفة' },
        sellPrice: { type: Type.NUMBER, description: 'سعر البيع' },
        wholesalePrice: { type: Type.NUMBER, description: 'سعر الجملة' },
        stock: { type: Type.NUMBER, description: 'الكمية المتاحة بالمخزن' },
        minStock: { type: Type.NUMBER, description: 'حد الأمان للتنبيه بنقص المخزون' },
        supplierId: { type: Type.STRING, description: 'معرف المورد الرئيسي' },
        supplierName: { type: Type.STRING, description: 'اسم المورد' },
        barcode: { type: Type.STRING, description: 'الباركود' },
        sku: { type: Type.STRING, description: 'كود الصنف SKU' },
      },
    },
  },
  {
    name: 'prepare_stock_audit',
    description: 'افتح صفحة المخزون واملأ نموذج تعديل أو جرد كمية صنف موجود بالمخزن.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productId: { type: Type.STRING, description: 'معرف الصنف من context.products' },
        productName: { type: Type.STRING, description: 'اسم الصنف' },
        adjustType: { type: Type.STRING, description: 'add (زيادة الكمية) أو deduct (خصم كمية)' },
        qty: { type: Type.NUMBER, description: 'الكمية المراد زيادتها أو خصمها' },
        actualStock: { type: Type.NUMBER, description: 'أو الرصيد الفعلي الجديد بالمخزن إذا ذكره المستخدم' },
        reason: { type: Type.STRING, description: 'سبب التعديل' },
      },
    },
  },
  {
    name: 'prepare_user',
    description: 'افتح صفحة إدارة المستخدمين واملأ نموذج إضافة موظف جديد وتعيين دوره وصلاحياته.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'الاسم الكامل للموظف' },
        email: { type: Type.STRING, description: 'البريد الإلكتروني' },
        phone: { type: Type.STRING, description: 'رقم الموبايل' },
        roleId: {
          type: Type.STRING,
          description: 'الدور الوظيفي: admin | accountant | warehouse | cashier | sales | auditor',
        },
        branch: { type: Type.STRING, description: 'الفرع' },
        treasuryAccess: { type: Type.STRING, description: 'صلاحية الخزائن' },
        aiAssistant: { type: Type.BOOLEAN, description: 'هل يُمنح صلاحية استخدام المساعد الذكي؟' },
      },
    },
  },
  {
    name: 'navigate_to_view',
    description: 'انتقل إلى صفحة معينة داخل النظام إذا طلب المستخدم فتح صفحة محددة فقط دون نموذج إدخال.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        targetView: {
          type: Type.STRING,
          description:
            'dashboard | orders-sales | pos-cashier | inventory | customers | suppliers | expenses | treasury | reports | user-management | settings',
        },
      },
      required: ['targetView'],
    },
  },
];

const ACTION_SUMMARIES: Record<string, string> = {
  prepare_sales_order: 'تم تجهيز نموذج الطلب الجديد وتعبئة بيانات العميل والأصناف والشحن تلقائياً. راجع البيانات واضغط "حفظ وإصدار الطلب" للتأكيد.',
  prepare_expense: 'تم فتح نموذج تسجيل المصروف وتعبئة البيانات المستخرجة. راجع القيم واضغط "حفظ المصروف" للتأكيد.',
  prepare_payment: 'تم فتح إيصال الدفع / التحصيل وتعبئة البيانات. راجع الحساب والمبلغ واضغط "حفظ الدفعة الآن" للتأكيد.',
  prepare_customer: 'تم فتح بطاقة العميل الجديد وتعبئة بياناته. راجعها واضغط "حفظ العميل" للتأكيد.',
  prepare_supplier: 'تم فتح بطاقة المورد الجديد وتعبئة البيانات. راجعها واضغط "حفظ المورد" للتأكيد.',
  prepare_supply_order: 'تم فتح فاتورة الشراء من المورد وتعبئة القيم. راجعها واضغط "حفظ فاتورة الشراء" للتأكيد.',
  prepare_supplier_return: 'تم فتح نموذج مرتجع البضاعة للمورد وتعبئة البيانات. راجعها واضغط "حفظ المرتجع" للتأكيد.',
  prepare_product: 'تم فتح بطاقة الصنف الجديد وتعبئة بياناته وأسعاره. راجعها واضغط "حفظ الصنف بالمخزن" للتأكيد.',
  prepare_stock_audit: 'تم فتح نموذج تعديل كمية المخزون وتعبئة الكمية والسبب. راجعها واضغط "حفظ تعديل الكمية" للتأكيد.',
  prepare_user: 'تم فتح نموذج إضافة موظف جديد وتعيين دوره وصلاحياته. راجع البيانات واضغط "إنشاء وتفعيل حساب الموظف" للتأكيد.',
  navigate_to_view: 'تم نقلك إلى الصفحة المطلوبة بنجاح.',
};

export interface AnalyzeResult {
  status: number;
  body: Record<string, unknown>;
}

export async function runErpAiAnalysis(prompt: unknown, context: unknown): Promise<AnalyzeResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      status: 503,
      body: {
        error: 'MISSING_API_KEY',
        message: 'يرجى إضافة متغير GEMINI_API_KEY في إعدادات البيئة (Secrets / Environment Variables) لتشغيل مساعد علاء الدين الذكي.',
      },
    };
  }

  if (!prompt || typeof prompt !== 'string') {
    return {
      status: 400,
      body: {
        error: 'INVALID_PROMPT',
        message: 'يرجى إدخال سؤال أو طلب تحليل صالح.',
      },
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const systemInstruction = `أنت "مساعد علاء الدين الذكي" (Aladdin AI Assistant) داخل نظام علاء الدين ERP لإدارة المبيعات والمخازن والخزينة والعملاء والموردين في مصر.
لديك مهمتان:
1) الإجابة التحليلية الدقيقة باللغة العربية على استفسارات المبيعات والمخزون والخزينة والأرباح استناداً إلى البيانات الحية المرفقة فقط (بالجنيه المصري ج.م) دون اختراع أرقام.
2) مساعدة المستخدم في إدخال البيانات بسرعة عبر استدعاء الأداة (Function Call) المناسبة فورياً كلما طلب إنشاء أو تسجيل أو تعديل أو إضافة أي معاملة (طلب مبيعات/أوردر، مصروف، دفعة تحصيل أو سداد، عميل جديد، مورد جديد، فاتورة شراء/توريد، مرتجع لمورد، صنف جديد، جرد/تعديل مخزون، موظف جديد، أو فتح شاشة معينة).

قواعد استدعاء الأدوات:
- عند طلب تسجيل أي بيانات، استدعِ الأداة المناسبة فوراً ولا تطلب من المستخدم ملء النموذج يدوياً قبل فتحه. استخرج كل رقم واسم وهاتف وعنوان وسعر وكمية ومصاريف شحن ذكرها المستخدم بدقة.
- إذا طابق اسم العميل أو المورد أو الصنف سجلاً في context.customers أو context.suppliers أو context.products، مرر الـ id المطابق، وإذا لم يطابق أو كان عميلاً جديداً مرر الاسم والهاتف والعنوان مباشرة.
- حوّل كلمات الشحن المصرية إلى القيم المعتمدة: "ارجنت"/"أرجنت"/"urgent" -> "أرجنت"، "ربع نقل" -> "عربية ربع نقل"، "نص نقل" -> "عربية نص نقل"، "جامبو" -> "عربية جامبو".
- حوّل طرق الدفع إلى: "كاش" | "إنستاباي" | "فودافون كاش" | "تحويل بنكي" | "آجل".
- عندما تستدعي أداة، يُفتح النموذج للمستخدم معبأً ليراجعه ويضغط حفظ بنفسه (لا تدّعِ أن السجل حُفظ نهائياً بل وضح أنه تم تجهيز النموذج وتعبئته للمراجعة والتأكيد).`;

    const contents = `بيانات النظام الحالية (JSON):
${JSON.stringify(context ?? {}, null, 2)}

طلب المستخدم:
${prompt}`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        tools: [{ functionDeclarations: ERP_FUNCTION_DECLARATIONS }],
      },
    });

    const fnCall = response.functionCalls?.[0];
    if (fnCall && fnCall.name && ACTION_SUMMARIES[fnCall.name]) {
      const cleanReply = response.text?.trim() || ACTION_SUMMARIES[fnCall.name];
      return {
        status: 200,
        body: {
          reply: cleanReply,
          action: {
            type: fnCall.name,
            args: fnCall.args ?? {},
          },
        },
      };
    }

    return {
      status: 200,
      body: {
        reply: response.text ?? 'لم أتمكن من صياغة رد واضح، يرجى إعادة المحاولة.',
      },
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'خطأ غير متوقع أثناء الاتصال بخدمة الذكاء الاصطناعي';
    const statusCode =
      errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')
        ? 403
        : errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')
        ? 429
        : errMsg.includes('API_KEY_INVALID') || errMsg.includes('400')
        ? 400
        : 500;

    return {
      status: statusCode,
      body: {
        error: 'GEMINI_API_ERROR',
        message: errMsg,
      },
    };
  }
}
