function formatOrder(orderDoc) {
    if (!orderDoc) {
        return null;
    }

    const { _id, ...rest } = orderDoc;
    return {
        id: _id.toString(),
        ...rest,
    };
}

function formatOrders(orderDocs) {
    return orderDocs.map(formatOrder);
}

module.exports = {
    formatOrder,
    formatOrders,
};

