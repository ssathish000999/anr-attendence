export async function ensureOptionalPhoneIndex(Employee) {
  const collection = Employee.collection;
  try {
    await Employee.createCollection();
  } catch (err) {
    if (err.codeName !== "NamespaceExists") throw err;
  }

  const indexes = await collection.indexes();
  const optionalPhoneIndex = indexes.find(
    (index) =>
      index.key?.organizationId === 1 &&
      index.key?.phone === 1 &&
      index.unique === true &&
      index.partialFilterExpression?.phone?.$type === "string"
  );

  for (const index of indexes) {
    if (index.key?.phone === 1 && index.name !== optionalPhoneIndex?.name) {
      await collection.dropIndex(index.name);
    }
  }

  if (!optionalPhoneIndex) {
    await collection.createIndex(
      { organizationId: 1, phone: 1 },
      {
        name: "organizationId_1_phone_1",
        unique: true,
        partialFilterExpression: { phone: { $type: "string" } },
      }
    );
  }
}
