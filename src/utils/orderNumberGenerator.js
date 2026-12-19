/**
 * Menghasilkan tanggal format YYYYMMDD dalam zona waktu WIB (Asia/Jakarta, UTC+7)
 */
const getDatePrefixWIB = (date = new Date()) => {
  const wibTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const year = wibTime.getUTCFullYear();
  const month = String(wibTime.getUTCMonth() + 1).padStart(2, '0');
  const day = String(wibTime.getUTCDate()).padStart(2, '0');
  return `AV-${year}${month}${day}-`;
};

/**
 * Menghasilkan nomor pesanan unik berformat AV-YYYYMMDD-XXX di dalam transaksi Prisma (tx).
 */
const generateOrderNumber = async (tx, offset = 0) => {
  const prefix = getDatePrefixWIB();

  const lastOrder = await tx.order.findFirst({
    where: {
      order_number: {
        startsWith: prefix,
      },
    },
    orderBy: {
      order_number: 'desc',
    },
    select: {
      order_number: true,
    },
  });

  let nextSequence = 1 + offset;
  if (lastOrder && lastOrder.order_number) {
    const suffix = lastOrder.order_number.slice(prefix.length);
    const parsed = parseInt(suffix, 10);
    if (!Number.isNaN(parsed)) {
      nextSequence = parsed + 1 + offset;
    }
  }

  return `${prefix}${String(nextSequence).padStart(3, '0')}`;
};

module.exports = {
  getDatePrefixWIB,
  generateOrderNumber,
};
